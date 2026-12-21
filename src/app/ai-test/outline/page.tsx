import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ProgramExplorer from "@/components/ai-test/portal/ProgramExplorer";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import TradeFinder from "@/components/ai-test/portal/TradeFinder";
import { CtaBand, MedicalNote, OutlinePromise, PageHero } from "@/components/ai-test/portal/marketing";
import { WRAP } from "@/components/ai-test/portal/styles";
import { countTrades, finderSuggestions, getActiveDiplomas, toProgramViews, type FinderSuggestion, type ProgramView } from "@/lib/ai-test/catalog";
import { LOCALE_INFO, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { outlinePath } from "@/lib/ai-test/locale-path";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { breadcrumbLd, getSeoContext, jsonLd, portalMetadata } from "@/lib/ai-test/seo";
import { getCurrentStudent } from "@/lib/ai-test/session";

export const dynamic = "force-dynamic";

// Tamam course outlines: program → shoba → us ka outline page. "?trade=<id>" (talash / dashboard se) → seedha
// usi shobe ka outline.
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDict(locale);
  return portalMetadata({ locale, path: "/outline", title: t.seo.outlinesTitle, description: t.seo.outlinesDescription, index: true });
}

export default async function KabiliqOutlinesPage({ searchParams }: { searchParams: Promise<{ trade?: string | string[] }> }) {
  const [base, locale, query] = await Promise.all([getPortalBase(), getLocale(), searchParams]);
  const t = getDict(locale);
  const o = t.outline;
  const rtl = LOCALE_INFO[locale].dir === "rtl";
  const to = (path: string) => portalPath(base, path);
  const tradeId = (Array.isArray(query.trade) ? query.trade[0] : query.trade || "").slice(0, 60);

  let programs: ProgramView[] = [];
  let loggedIn = false;
  let totalTrades = 0;
  let suggestions: FinderSuggestion[] = [];
  try {
    const [diplomas, student] = await Promise.all([getActiveDiplomas(), getCurrentStudent()]);
    programs = toProgramViews(diplomas, locale);
    totalTrades = countTrades(diplomas);
    suggestions = finderSuggestions(diplomas, locale);
    loggedIn = Boolean(student);
  } catch {
    return <SetupMissing />;
  }

  if (tradeId) {
    const key = programs.flatMap((program) => program.groups.flatMap((group) => group.trades)).find((trade) => trade.id === tradeId)?.outline;
    // redirect() khud "throw" karta hai — try ke bahar.
    if (key) redirect(to(outlinePath(key)));
  }

  // Sirf woh programs / shobe jin ka outline hai.
  const withOutlines = programs
    .map((program) => {
      const groups = program.groups
        .map((group) => ({ ...group, trades: group.trades.filter((trade) => trade.outline) }))
        .filter((group) => group.trades.length > 0);
      return { ...program, groups, trades: groups.flatMap((group) => group.trades.map((trade) => trade.name)) };
    })
    .filter((program) => program.trades.length > 0);
  const hasMedical = withOutlines.some((item) => item.field === "medical");

  const seo = await getSeoContext();
  const crumbs = breadcrumbLd(seo, locale, [
    { name: t.nav.home, path: "/" },
    { name: o.indexCrumb, path: "/outline" },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(crumbs) }} />
      <PageHero rtl={rtl} home={{ href: to("/"), label: t.nav.home }} eyebrow={o.eyebrow} title={o.indexTitle} subtitle={o.indexSubtitle} current={o.indexCrumb}>
        {totalTrades > 0 && (
          <div className="kq-rise kq-delay-3 relative z-20 mt-6 max-w-xl">
            <p className="mb-2 text-sm font-semibold text-slate-300">{o.findLabel}</p>
            <TradeFinder total={totalTrades} target="/outline" suggestions={suggestions} />
          </div>
        )}
      </PageHero>

      <section className={`${WRAP} space-y-6 py-8 sm:py-10`}>
        <OutlinePromise title={o.alwaysTitle} body={o.alwaysBody} points={o.points} note={o.topicsOnly} rtl={rtl} />
        <div className="min-w-0 space-y-6">
          {withOutlines.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#D8D0BC] bg-white p-8 text-center text-slate-500">{o.empty}</p>
          ) : (
            <ProgramExplorer programs={withOutlines} loggedIn={loggedIn} />
          )}
          {hasMedical && <MedicalNote title={t.landing.disclaimerTitle} body={t.landing.disclaimer} />}
        </div>
      </section>

      <CtaBand
        rtl={rtl}
        background="kq-paper-2"
        title={t.landing.finalTitle}
        body={t.landing.finalBody}
        primary={loggedIn ? { href: to("/dashboard"), label: t.home.goAccount } : { href: to("/guidelines"), label: t.home.start }}
        secondary={{ href: to("/verify"), label: t.home.verifyCta }}
      />
    </>
  );
}
