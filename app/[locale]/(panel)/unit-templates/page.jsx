// قوالب الوحدات
import { Suspense } from "react";
import { connection } from "next/server";
import { getPageAccess } from "@/lib/auth";
import { getUnitTemplates } from "@/services/unit-template.service";
import { getActivities } from "@/services/activity.service";
import { prisma } from "@/lib/prisma";
import UnitTemplatesView from "@/components/unit-templates/UnitTemplatesView";
import NoAccess from "@/components/common/NoAccess";
import Loading from "@/components/common/Loading";

async function Content() {
  const { allowed } = await getPageAccess("unitTemplates.manage");
  if (!allowed) return <NoAccess />;
  await connection();
  const [templates, activities, companies] = await Promise.all([
    getUnitTemplates(),
    getActivities(),
    prisma.company.findMany({
      where: { provisionedAt: { not: null } },
      orderBy: { serialNo: "asc" },
      select: {
        id: true,
        serialNo: true,
        code: true,
        arName: true,
        enName: true,
        activity: { select: { arName: true, enName: true } },
      },
    }),
  ]);
  return (
    <UnitTemplatesView
      templates={templates}
      activities={activities.map((a) => ({
        id: a.id,
        arName: a.arName,
        enName: a.enName,
      }))}
      companies={companies}
    />
  );
}

export default function Page(props) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  );
}
