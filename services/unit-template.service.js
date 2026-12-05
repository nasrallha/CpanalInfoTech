import "server-only";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { writeUnits } from "@/lib/provision";
import { audit } from "./audit.service";

// ============================================================
// قوالب الوحدات (حبة، كرتونة، كيلو...) ← جدول units عند الشركات
// - شركة جديدة: الأساسية + وحدات نشاطها بس (وباقي وحدات البرنامج بتتشال)
// - بعد كده: «إضافة لشركات» ← الوحدات المختارة بتتضاف للشركات المختارة
// - الشركة تقدر تعدّل وحداتها وتضيف عليها من البرنامج عادي
// ============================================================

export async function getUnitTemplates() {
  const rows = await prisma.unitTemplate.findMany({
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    include: { activities: { select: { activityId: true } } },
  });
  return rows.map(({ activities, ...r }) => ({
    ...r,
    activityIds: activities.map((a) => a.activityId),
  }));
}

function handleUnique(e) {
  if (e?.code === "P2002") throw new AppError("UnitTemplateNameExists");
  throw e;
}

// الأنشطة الموجودة بس (رقم نشاط اتمسح بيتجاهل)
async function validActivityIds(ids) {
  if (!ids?.length) return [];
  const rows = await prisma.activity.findMany({
    where: { id: { in: ids } },
    select: { id: true },
  });
  return rows.map((r) => r.id);
}

export async function createUnitTemplate({ activityIds, ...data }, user) {
  data.rentPeriod = data.rentPeriod ?? null;
  const acts = await validActivityIds(activityIds);
  let t;
  try {
    t = await prisma.unitTemplate.create({
      data: {
        ...data,
        activities: { create: acts.map((activityId) => ({ activityId })) },
      },
      select: { id: true },
    });
  } catch (e) {
    handleUnique(e);
  }
  await audit(user, "unitTemplate.create", { details: { name: data.arName } });
  return t;
}

export async function updateUnitTemplate({ id, activityIds, ...data }, user) {
  data.rentPeriod = data.rentPeriod ?? null;
  const acts = await validActivityIds(activityIds);
  try {
    await prisma.$transaction([
      prisma.unitTemplate.update({ where: { id }, data }),
      prisma.unitTemplateActivity.deleteMany({ where: { unitTemplateId: id } }),
      prisma.unitTemplateActivity.createMany({
        data: acts.map((activityId) => ({ unitTemplateId: id, activityId })),
      }),
    ]);
  } catch (e) {
    if (e?.code === "P2025") throw new AppError("NotFound");
    handleUnique(e);
  }
  await audit(user, "unitTemplate.update", { details: { name: data.arName } });
  return { id };
}

export async function deleteUnitTemplate(id, user) {
  const t = await prisma.unitTemplate.findUnique({
    where: { id },
    select: { arName: true },
  });
  if (!t) throw new AppError("NotFound");
  await prisma.unitTemplate.delete({ where: { id } });
  await audit(user, "unitTemplate.delete", { details: { name: t.arName } });
  return { id };
}

const toUnit = (t) => ({
  arName: t.arName,
  enName: t.enName,
  allowDecimals: t.allowDecimals,
  rentPeriod: t.rentPeriod ?? null,
});

// ------------------------------------------------------------
// شركة جديدة (وقت «إنشاء القاعدة»): الأساسية + وحدات نشاطها بس
// مفيش قوالب نشطة خالص ← وحدات البرنامج الأساسي تفضل زي ما هي
// ------------------------------------------------------------
export async function applyUnitTemplatesAtProvision(companyId) {
  const c = await prisma.company.findUnique({
    where: { id: companyId },
    select: { dbName: true, activityId: true },
  });
  if (!c) throw new AppError("NotFound");
  const templates = await prisma.unitTemplate.findMany({
    where: {
      isActive: true,
      OR: [
        { isBase: true },
        ...(c.activityId
          ? [{ activities: { some: { activityId: c.activityId } } }]
          : []),
      ],
    },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });
  if (!templates.length) return { added: 0, existing: 0, removed: 0 };
  return writeUnits(c.dbName, templates.map(toUnit), { replace: true });
}

// ------------------------------------------------------------
// إضافة وحدات مختارة لشركات مختارة (الموجود بنفس الاسم متتلمسش)
// ------------------------------------------------------------
export async function addUnitsToCompanies({ unitIds, ids }, user) {
  const templates = await prisma.unitTemplate.findMany({
    where: { id: { in: unitIds } },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });
  if (!templates.length) throw new AppError("NotFound");
  const rows = await prisma.company.findMany({
    where: { id: { in: ids }, provisionedAt: { not: null } },
    orderBy: { serialNo: "asc" },
    select: { id: true, code: true, arName: true, enName: true, dbName: true },
  });
  const results = [];
  for (const { dbName, ...c } of rows) {
    try {
      const r = await writeUnits(dbName, templates.map(toUnit));
      results.push({ ...c, ok: true, ...r });
    } catch (e) {
      results.push({
        ...c,
        error: e instanceof AppError ? e.code : "UnitTemplatesFailed",
        details:
          e instanceof AppError
            ? e.details
            : { message: e?.message ?? "Unknown" },
      });
    }
  }
  await audit(user, "unitTemplate.apply", {
    details: {
      units: templates.map((t) => t.arName),
      companies: results.filter((r) => r.ok).map((r) => r.code),
      failed: results.filter((r) => r.error).map((r) => r.code),
    },
  });
  return { results };
}
