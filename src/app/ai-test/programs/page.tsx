import type { Metadata } from "next";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import { CtaBand, LevelRows, LevelStairs, MedicalNote, PageHero, ProgramCard, SectionHeading } from "@/components/ai-test/portal/marketing";
import { WRAP } from "@/components/ai-test/portal/styles";
import { getActiveDiplomas, toProgramViews, type ProgramView } from "@/lib/ai-test/catalog";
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
  try {
    const [diplomas, allLevels, student] = await Promise.all([getActiveDiplomas(), getAllLevels(), getCurrentStudent()]);
    programs = toProgramViews(diplomas, locale);
    levels = publicLevels(allLevels, locale);
    loggedIn = Boolean(student);
  } catch {
    return <SetupMissing />;
  }

  const technical = programs.filter((item) => item.field === "technical");
  const medical = programs.filter((item) => item.field === "medical");
  const groups = [
    { key: "technical", title: p.technicalTitle, items: technical },
    { key: "medical", title: p.medicalTitle, items: medical },
  ].filter((group) => group.items.length > 0);
  const labels = { technical: l.fieldTechnical, medical: l.fieldMedical, more: l.moreTrades };

  const seo = await getSeoContext();
  const crumbs = breadcrumbLd(seo, locale, [
    { name: t.nav.home, path: "/" },
    { name: p.eyebrow, path: "/programs" },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(crumbs) }} />
      <PageHero rtl={rtl} home={{ href: to("/"), label: t.nav.home }} eyebrow={p.eyebrow} title={p.title} subtitle={p.subtitle} current={t.nav.programs} />

      <section className={`${WRAP} py-14 sm:py-20`}>
        {groups.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">{p.empty}</p>
        ) : (
          <div className="space-y-12">
            {groups.map((group) => (
              <div key={group.key}>
                {/* Ek hi qism ho to alag surkhi ki zaroorat nahi. */}
                {groups.length > 1 && <h2 className="kq-display kq-h3 mb-5 text-[#0B1F3A]">{group.title}</h2>}
                <ul className={`grid gap-5 ${group.items.length > 1 ? "md:grid-cols-2" : "max-w-3xl"}`}>
                  {group.items.map((program) => (
                    <ProgramCard key={program.id} program={program} labels={labels} />
                  ))}
                </ul>
              </div>
            ))}
            {medical.length > 0 && <MedicalNote title={l.disclaimerTitle} body={l.disclaimer} />}
          </div>
        )}
      </section>

      {levels.length > 0 && (
        <section id="levels" className="border-t border-slate-200/70 bg-white">
          <div className={`${WRAP} py-16 sm:py-24`}>
            <SectionHeading eyebrow={l.levelsEyebrow} title={l.levelsTitle} subtitle={l.levelsSubtitle} />
            <div className="mx-auto mt-12 hidden max-w-4xl md:block">
              <LevelStairs levels={levels} legend={l.levelLegend} />
            </div>
            <div className="mt-10 md:hidden">
              <LevelRows levels={levels} questions={l.levelQuestions} />
            </div>
          </div>
        </section>
      )}

      <CtaBand
        rtl={rtl}
        background={levels.length > 0 ? "bg-white" : "bg-[#F4F7FB]"}
        title={l.finalTitle}
        body={l.finalBody}
        primary={loggedIn ? { href: to("/dashboard"), label: t.home.goAccount } : { href: to("/guidelines"), label: t.home.start }}
        secondary={{ href: to("/verify"), label: t.home.verifyCta }}
      />
    </>
  );
}
