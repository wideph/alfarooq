import type { Metadata } from "next";
import { redirect } from "next/navigation";
import RegisterForm from "@/components/ai-test/portal/RegisterForm";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import { getActiveDiplomas } from "@/lib/ai-test/catalog";
import { pickGroup, pickName, readI18n, readProgramField } from "@/lib/ai-test/content";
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

export default async function KabiliqRegisterPage({ searchParams }: { searchParams: Promise<{ trade?: string | string[] }> }) {
  const [base, locale, query] = await Promise.all([getPortalBase(), getLocale(), searchParams]);
  const tradeId = (Array.isArray(query.trade) ? query.trade[0] : query.trade || "").slice(0, 60);
  if (await getCurrentStudent().catch(() => null)) redirect(portalPath(base, "/dashboard"));

  try {
    const [diplomas, settings, levels] = await Promise.all([getActiveDiplomas(), getResolvedAiTestSettings(), getAllLevels()]);
    return (
      <RegisterForm
        diplomas={diplomas.map((diploma) => ({
          id: diploma.id,
          name: pickName(diploma.name, diploma.i18n, locale),
          en: readI18n(diploma.i18n).en?.name || diploma.name,
          medical: readProgramField(diploma.i18n) === "medical",
          technologies: diploma.technologies.map((technology) => ({
            id: technology.id,
            name: pickName(technology.name, technology.i18n, locale),
            en: readI18n(technology.i18n).en?.name || technology.name,
            group: pickGroup(technology.i18n, locale),
          })),
        }))}
        levels={publicLevels(levels, locale)}
        dataDisclaimer={localizedSettingsTexts(settings, locale).dataDisclaimer}
        resetEmail={settings.resetEmail}
        initialTradeId={tradeId}
      />
    );
  } catch {
    return <SetupMissing />;
  }
}
