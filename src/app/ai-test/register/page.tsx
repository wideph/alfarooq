import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import RegisterForm from "@/components/ai-test/portal/RegisterForm";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { getCurrentStudent } from "@/lib/ai-test/session";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";
import { getAllLevels, publicLevels } from "@/lib/ai-test/levels";

export const dynamic = "force-dynamic";

export default async function AiTestRegisterPage() {
  const base = await getPortalBase();
  if (await getCurrentStudent().catch(() => null)) redirect(portalPath(base, "/dashboard"));

  try {
    const [diplomas, settings, levels] = await Promise.all([
      prisma.aiTestDiplomaType.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          name: true,
          technologies: {
            where: { isActive: true },
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
            select: { id: true, name: true },
          },
        },
      }),
      getResolvedAiTestSettings(),
      getAllLevels(),
    ]);
    return (
      <RegisterForm
        diplomas={diplomas.filter((diploma) => diploma.technologies.length > 0)}
        levels={publicLevels(levels)}
        dataDisclaimer={settings.dataDisclaimer}
        resetEmail={settings.resetEmail}
      />
    );
  } catch {
    return <SetupMissing />;
  }
}
