import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import RegisterForm from "@/components/ai-test/portal/RegisterForm";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import { pickName } from "@/lib/ai-test/content";
import { getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { getCurrentStudent } from "@/lib/ai-test/session";
import { getResolvedAiTestSettings, localizedSettingsTexts } from "@/lib/ai-test/settings";
import { getAllLevels, publicLevels } from "@/lib/ai-test/levels";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getDict(await getLocale()).nav.register };
}

export default async function KabiliqRegisterPage() {
  const [base, locale] = await Promise.all([getPortalBase(), getLocale()]);
  if (await getCurrentStudent().catch(() => null)) redirect(portalPath(base, "/dashboard"));

  try {
    const [diplomas, settings, levels] = await Promise.all([
      prisma.aiTestDiplomaType.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          name: true,
          i18n: true,
          technologies: {
            where: { isActive: true },
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
            select: { id: true, name: true, i18n: true },
          },
        },
      }),
      getResolvedAiTestSettings(),
      getAllLevels(),
    ]);
    return (
      <RegisterForm
        diplomas={diplomas
          .filter((diploma) => diploma.technologies.length > 0)
          .map((diploma) => ({
            id: diploma.id,
            name: pickName(diploma.name, diploma.i18n, locale),
            technologies: diploma.technologies.map((technology) => ({
              id: technology.id,
              name: pickName(technology.name, technology.i18n, locale),
            })),
          }))}
        levels={publicLevels(levels, locale)}
        dataDisclaimer={localizedSettingsTexts(settings, locale).dataDisclaimer}
        resetEmail={settings.resetEmail}
      />
    );
  } catch {
    return <SetupMissing />;
  }
}
