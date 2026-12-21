import type { Metadata } from "next";
import ProgramExplorer from "@/components/ai-test/portal/ProgramExplorer";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import TradeFinder from "@/components/ai-test/portal/TradeFinder";
import { CtaBand, LevelNotes, LevelRows, MedicalNote, PageHero, SectionHeading } from "@/components/ai-test/portal/marketing";
import { WRAP } from "@/components/ai-test/portal/styles";
import { countTrades, finderSuggestions, getActiveDiplomas, toProgramViews, type FinderSuggestion, type ProgramView } from "@/lib/ai-test/catalog";
import { LOCALE_INFO, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getAllLevels, publicLevels } from "@/lib/ai-test/levels";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { breadcrumbLd, getSeoContext, jsonLd, portalMetadata } from "@/lib/ai-test/seo";
import { getCurrentStudent } from "@/lib/ai-test/session";

export const dynamic = "force-dynamic";

// Programs (technical + medical) aur 5 levels ki poori tafseel.
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDict(locale);
  return portalMetadata({ locale, path: "/programs", title: t.seo.programsTitle, description: t.seo.programsDescription, index: true });
}

export default async function KabiliqProgramsPage() {
  const [base, locale] = await Promise.all([getPortalBase(), getLocale()]);
  const t = getDict(locale);
  const l = t.landing;
  const p = t.pages.programs;
  const rtl = LOCALE_INFO[locale].dir === "rtl";
  const to = (path: string) => portalPath(base, path);

  let programs: ProgramView[] = [];
  let levels: ReturnType<typeof publicLevels> = [];
  let loggedIn = false;
  let totalTrades = 0;
  let suggestions: FinderSuggestion[] = [];
  try {
    const [diplomas, allLevels, student] = await Promise.all([getActiveDiplomas(), getAllLevels(), getCurrentStudent()]);
    programs = toProgramViews(diplomas, locale);
    totalTrades = countTrades(diplomas);
    suggestions = finderSuggestions(diplomas, locale);
    levels = publicLevels(allLevels, locale);
    loggedIn = Boolean(student);
  } catch {
    return <SetupMissing />;
  }

  const hasMedical = programs.some((item) => item.field === "medical");
  const seo = await getSeoContext();
  const crumbs = breadcrumbLd(seo, locale, [
    { name: t.nav.home, path: "/" },
    { name: p.eyebrow, path: "/programs" },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(crumbs) }} />
      <PageHero rtl={rtl} home={{ href: to("/"), label: t.nav.home }} eyebrow={p.eyebrow} title={p.title} subtitle={p.subtitle} current={t.nav.programs}>
        {!loggedIn && totalTrades > 0 && (
          <div className="kq-rise kq-delay-3 relative z-20 mt-6 max-w-xl">
            <TradeFinder total={totalTrades} suggestions={suggestions} />
          </div>
        )}
      </PageHero>

      <section className={`${WRAP} py-10 sm:py-14`}>
        {programs.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#D8D0BC] bg-white p-8 text-center text-slate-500">{p.empty}</p>
        ) : (
          <div className="space-y-6">
            <ProgramExplorer programs={programs} loggedIn={loggedIn} />
            {hasMedical && <MedicalNote title={l.disclaimerTitle} body={l.disclaimer} />}
          </div>
        )}
      </section>

      {levels.length > 0 && (
        <section id="levels" className="kq-paper-2 border-t border-[#E4DDCC]">
          <div className={`${WRAP} grid gap-x-12 gap-y-8 py-14 sm:py-16 lg:grid-cols-[.72fr_1.28fr] lg:items-center`}>
            <div className="min-w-0">
              <SectionHeading eyebrow={l.levelsEyebrow} title={l.levelsTitle} subtitle={l.levelsSubtitle} align="start" />
              <p className="kq-reveal mt-4 text-sm leading-7 text-slate-500">
                {l.levelLegend}. {p.levelsNote}
              </p>
            </div>
            <div className="min-w-0">
              <div className="hidden md:block">
                <LevelNotes levels={levels} questions={l.levelQuestions} />
              </div>
              <div className="md:hidden">
                <LevelRows levels={levels} questions={l.levelQuestions} />
              </div>
            </div>
          </div>
        </section>
      )}

      <CtaBand
        rtl={rtl}
        background={levels.length > 0 ? "kq-paper-2" : "kq-paper"}
        title={l.finalTitle}
        body={l.finalBody}
        primary={loggedIn ? { href: to("/dashboard"), label: t.home.goAccount } : { href: to("/guidelines"), label: t.home.start }}
        secondary={{ href: to("/verify"), label: t.home.verifyCta }}
      />
    </>
  );
}
