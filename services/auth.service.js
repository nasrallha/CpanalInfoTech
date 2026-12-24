import "server-only";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { DUMMY_HASH, hashPassword, verifyPassword } from "@/lib/password";
import { clientInfo, createSession, deleteCurrentSession } from "@/lib/auth";
import { audit } from "./audit.service";

// أول تشغيل: مفيش أي موظف ← شاشة إنشاء صاحب اللوحة
export async function hasAnyStaff() {
  return (await prisma.staff.count()) > 0;
}

export async function setupOwner(data) {
  if (await hasAnyStaff()) throw new AppError("AlreadySetUp");
  const staff = await prisma.staff.create({
    data: {
      username: data.username,
      arName: data.arName,
      enName: data.enName,
      passwordHash: await hashPassword(data.password),
      isOwner: true,
    },
    select: { id: true },
  });
  await createSession(staff.id);
  await audit({ id: staff.id }, "staff.setup");
  return { id: staff.id };
}


// قفل محاولات الدخول: بنعتمد على سجل العمليات (AuditLog) من غير أي تغيير
// في سكيمة قاعدة البيانات. 5 محاولات غلط للحساب، أو 20 من نفس الـ IP،
// خلال 15 دقيقة = إيقاف مؤقت لحد ما المحاولات القديمة تخرج من النافذة.
const LOGIN_LOCK_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILED_PER_ACCOUNT = 5;
const LOGIN_MAX_FAILED_PER_IP = 20;

async function assertLoginNotLocked(staff) {
  const since = new Date(Date.now() - LOGIN_LOCK_WINDOW_MS);

  if (staff) {
    // العدّ بيبدأ من آخر دخول ناجح، عشان المحاولات القديمة قبل الدخول
    // الناجح ما تقفلش الحساب بعد ما صاحبه دخل فعلاً
    const lastSuccess = await prisma.auditLog.findFirst({
      where: { staffId: staff.id, action: "login" },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });
    const from =
      lastSuccess && lastSuccess.createdAt > since
        ? lastSuccess.createdAt
        : since;
    const failedForAccount = await prisma.auditLog.count({
      where: {
        staffId: staff.id,
        action: "login.failed",
        createdAt: { gt: from },
      },
    });
    if (failedForAccount >= LOGIN_MAX_FAILED_PER_ACCOUNT) {
      throw new AppError("LoginLocked");
    }
  }

  let ip = null;
  try {
    ip = (await clientInfo()).ip;
  } catch {
    ip = null;
  }
  if (ip) {
    const failedForIp = await prisma.auditLog.count({
      where: { ip, action: "login.failed", createdAt: { gte: since } },
    });
    if (failedForIp >= LOGIN_MAX_FAILED_PER_IP) {
      throw new AppError("LoginLocked");
    }
  }
}

export async function login({ username, password }) {
  const staff = await prisma.staff.findUnique({
    where: { username: username.trim() },
    select: {
      id: true,
      passwordHash: true,
      isActive: true,
      isOwner: true,
      role: { select: { isActive: true } },
    },
  });
  // القفل قبل التحقق من كلمة المرور، عشان المحاولة الصحيحة نفسها تترفض
  // طول فترة القفل
  await assertLoginNotLocked(staff);
  // نفس الوقت تقريباً سواء الاسم موجود ولا لأ
  const ok = await verifyPassword(password, staff?.passwordHash ?? DUMMY_HASH);
  if (!staff || !ok) {
    // بنربط المحاولة الفاشلة بالحساب لو موجود، عشان قفل الحساب يشتغل
    await audit(staff ? { id: staff.id } : null, "login.failed", {
      details: { username: username.slice(0, 50) },
    });
    throw new AppError("InvalidCredentials");
  }
  if (
    !staff.isActive ||
    (!staff.isOwner && staff.role && !staff.role.isActive)
  ) {
    throw new AppError("AccountDisabled");
  }
  await prisma.staff.update({
    where: { id: staff.id },
    data: { lastLoginAt: new Date() },
  });
  await createSession(staff.id);
  await audit({ id: staff.id }, "login");
  return { id: staff.id };
}

export async function logout() {
  await deleteCurrentSession();
}
