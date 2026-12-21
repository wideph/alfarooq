import type { Metadata } from "next";
import { CalendarCheck, Download, FileText, GraduationCap, QrCode, ScanLine, ShieldCheck, UserRound } from "lucide-react";
import SampleShowcase from "@/components/ai-test/portal/SampleShowcase";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import VerifyForm from "@/components/ai-test/portal/VerifyForm";
import { CtaBand, MedicalNote, PageHero, SectionHeading } from "@/components/ai-test/portal/marketing";
import { WRAP } from "@/components/ai-test/portal/styles";
import { getActiveDiplomas, sampleCertificateView } from "@/lib/ai-test/catalog";
import type { CertificateView } from "@/lib/ai-test/certificates";
import { LOCALE_INFO, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getAllLevels } from "@/lib/ai-test/levels";
import { getPortalBase, getPublicPortalUrl, portalPath } from "@/lib/ai-test/portal-server";
import { breadcrumbLd, getSeoContext, jsonLd, portalMetadata } from "@/lib/ai-test/seo";
import { getCurrentStudent } from "@/lib/ai-test/session";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";

export const dynamic = "force-dynamic";

// Certificate ke baare mein: namoona (teeno zabanen), us par kya darj hota hai, tasdeeq ka tareeqa.
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDict(locale);
  return portalMetadata({
    locale,
    path: "/certificate",
    title: t.seo.certificateTitle,
    description: t.seo.certificateDescription,
    index: true,
    absoluteTitle: true,
  });
}

const PART_ICONS = [UserRound, GraduationCap, QrCode, CalendarCheck];
const VERIFY_ICONS = [ScanLine, FileText, ShieldCheck];

export default async function KabiliqCertificatePage() {
  const [base, locale] = await Promise.all([getPortalBase(), getLocale()]);
  const t = getDict(locale);
  const l = t.landing;
  const p = t.pages.certificate;
  const rtl = LOCALE_INFO[locale].dir === "rtl";
  const to = (path: string) => portalPath(base, path);

  let sample: CertificateView;
  let loggedIn = false;
  try {
    const [settings, diplomas, levels, student] = await Promise.all([
      getResolvedAiTestSettings(),
      getActiveDiplomas(),
      getAllLevels(),
      getCurrentStudent(),
    ]);
    sample = sampleCertificateView(diplomas, levels, await getPublicPortalUrl(settings.testDomain));
    loggedIn = Boolean(student);
  } catch {
    return <SetupMissing />;
  }

  const seo = await getSeoContext();
  const crumbs = breadcrumbLd(seo, locale, [
    { name: t.nav.home, path: "/" },
    { name: t.nav.certificate, path: "/certificate" },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(crumbs) }} />
      {/* ── Unwan + asal namoona (teeno zabanen) ── */}
      <PageHero
        rtl={rtl}
        home={{ href: to("/"), label: t.nav.home }}
        eyebrow={p.eyebrow}
        title={p.title}
        subtitle={p.subtitle}
        current={t.nav.certificate}
        aside={<SampleShowcase view={sample} hint={p.sampleHint} label={t.common.language} />}
      />

      {/* ── Certificate par kya darj hota hai ── */}
      <section className="kq-paper">
        <div className={`${WRAP} py-14 sm:py-16`}>
          <SectionHeading eyebrow={l.certEyebrow} title={p.partsTitle} />
          <ul className="mt-9 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {p.parts.map((part, index) => {
              const Icon = PART_ICONS[index] || QrCode;
              return (
                <li key={part.title} className="kq-reveal kq-marks relative rounded-2xl border border-[#E4DDCC] bg-white p-6">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-[#0B1F3A] text-[#E3B755]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="kq-display kq-h3 mt-4 text-[#0B1F3A]">{part.title}</h3>
                  <p className="kq-prose mt-1.5 text-[0.95rem] text-slate-600">{part.body}</p>
                </li>
              );
            })}
          </ul>
          <div className="kq-reveal mt-3.5 flex flex-col gap-4 rounded-2xl border border-[#E4DDCC] bg-[#F4EFE3] p-5 sm:flex-row sm:items-center sm:p-6">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#0B1F3A] text-[#E3B755]">
              <Download className="h-5 w-5" />
            </span>
            <div>
              <h3 className="kq-display kq-h3 text-[#0B1F3A]">{p.downloadTitle}</h3>
              <p className="kq-prose mt-1 text-[0.95rem] text-slate-600">{p.downloadBody}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Tasdeeq ka tareeqa + yahin form ── */}
      <section className="kq-paper-2 border-t border-[#E4DDCC]">
        <div className={`${WRAP} grid gap-x-12 gap-y-9 py-14 sm:py-16 lg:grid-cols-[1.05fr_.95fr] lg:items-start`}>
          <div>
            <SectionHeading eyebrow={t.footer.employers} title={p.verifyTitle} subtitle={p.verifySubtitle} align="start" />
            <ol className="mt-7 space-y-2.5">
              {p.verifySteps.map((step, index) => {
                const Icon = VERIFY_ICONS[index] || ShieldCheck;
                return (
                  <li key={step.title} className="kq-reveal flex gap-4 rounded-2xl border border-[#E4DDCC] bg-white p-4 sm:p-5">
                    <span className="kq-num w-8 shrink-0 text-[2.4rem] leading-none text-[#0B1F3A]" dir="ltr">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="kq-display kq-h3 flex items-center gap-2 text-[#0B1F3A]">
                        <Icon className="h-[1.1rem] w-[1.1rem] shrink-0 text-teal-700" />
                        {step.title}
                      </h3>
                      <p className="kq-prose mt-0.5 text-[0.95rem] text-slate-600">{step.body}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="kq-reveal kq-shadow kq-marks relative rounded-2xl border border-[#E4DDCC] bg-white p-6 sm:p-8 lg:sticky lg:top-24">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-[#0B1F3A] text-[#E3B755]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h3 className="kq-display kq-h3 mt-4 text-[#0B1F3A]">{t.verify.title}</h3>
            <p className="mb-5 mt-1 text-sm leading-7 text-slate-600">{t.home.verifyBody}</p>
            <VerifyForm />
          </div>
        </div>
        <div className={`${WRAP} pb-14 sm:pb-16`}>
          <MedicalNote title={l.disclaimerTitle} body={l.disclaimer} />
        </div>
      </section>

      <CtaBand
        rtl={rtl}
        title={l.finalTitle}
        body={l.finalBody}
        primary={loggedIn ? { href: to("/dashboard"), label: t.home.goAccount } : { href: to("/guidelines"), label: t.home.start }}
        secondary={{ href: to("/verify"), label: t.home.verifyCta }}
      />
    </>
  );
}
