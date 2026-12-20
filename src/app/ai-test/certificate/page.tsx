import type { Metadata } from "next";
import { CalendarCheck, Download, GraduationCap, QrCode, ScanLine, ShieldCheck, UserRound, FileText } from "lucide-react";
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
      <PageHero rtl={rtl} home={{ href: to("/"), label: t.nav.home }} eyebrow={p.eyebrow} title={p.title} subtitle={p.subtitle} current={t.nav.certificate} />

      {/* ── Namoona ── */}
      <section className="relative isolate overflow-hidden bg-[#0B1F3A] text-white">
        <div
          className="absolute inset-0 -z-10 rtl:-scale-x-100"
          style={{
            backgroundImage:
              "radial-gradient(46rem 30rem at 10% 0%, rgba(20,184,166,.26), transparent 60%), radial-gradient(40rem 28rem at 100% 100%, rgba(184,137,43,.2), transparent 60%)",
          }}
          aria-hidden
        />
        <div className="kq-pattern absolute inset-0 -z-10 opacity-[0.05]" aria-hidden />
        <div className={`${WRAP} py-16 sm:py-20`}>
          <SectionHeading title={p.sampleTitle} tone="dark" />
          <div className="mx-auto mt-8 max-w-4xl">
            <SampleShowcase view={sample} hint={p.sampleHint} label={t.common.language} />
          </div>
        </div>
      </section>

      {/* ── Certificate par kya darj hota hai ── */}
      <section className="border-b border-slate-200/70 bg-white">
        <div className={`${WRAP} py-16 sm:py-24`}>
          <SectionHeading eyebrow={l.certEyebrow} title={p.partsTitle} />
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {p.parts.map((part, index) => {
              const Icon = PART_ICONS[index] || QrCode;
              return (
                <li key={part.title} className="kq-reveal rounded-3xl border border-slate-200/80 bg-[#F7F9FC] p-6">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#0B1F3A] text-teal-300">
                    <Icon className="h-6 w-6" />
                  </span>
                  <h3 className="kq-display kq-h3 mt-5 text-[#0B1F3A]">{part.title}</h3>
                  <p className="kq-prose mt-2 text-slate-600">{part.body}</p>
                </li>
              );
            })}
          </ul>
          <div className="kq-reveal kq-shadow mt-5 flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 sm:flex-row sm:items-center sm:p-7">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-600/10">
              <Download className="h-6 w-6" />
            </span>
            <div>
              <h3 className="kq-display kq-h3 text-[#0B1F3A]">{p.downloadTitle}</h3>
              <p className="kq-prose mt-1 text-slate-600">{p.downloadBody}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Tasdeeq ka tareeqa + yahin form ── */}
      <section className="bg-[#F4F7FB]">
        <div className={`${WRAP} grid gap-x-12 gap-y-10 py-16 sm:py-24 lg:grid-cols-[1.05fr_.95fr] lg:items-start`}>
          <div>
            <SectionHeading eyebrow={t.footer.employers} title={p.verifyTitle} subtitle={p.verifySubtitle} align="start" />
            <ol className="mt-8 space-y-3">
              {p.verifySteps.map((step, index) => {
                const Icon = VERIFY_ICONS[index] || ShieldCheck;
                return (
                  <li key={step.title} className="kq-reveal kq-shadow flex gap-4 rounded-3xl border border-slate-200/80 bg-white p-5">
                    <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#0B1F3A] text-teal-300">
                      <Icon className="h-6 w-6" />
                      <span className="kq-num absolute -end-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-teal-500 text-[0.7rem] font-bold text-white ring-2 ring-white" dir="ltr">
                        {index + 1}
                      </span>
                    </span>
                    <div>
                      <h3 className="kq-display text-lg text-[#0B1F3A]">{step.title}</h3>
                      <p className="kq-prose mt-0.5 text-slate-600">{step.body}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="kq-reveal kq-shadow rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 lg:sticky lg:top-24">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-600/10">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <h3 className="kq-display kq-h3 mt-4 text-[#0B1F3A]">{t.verify.title}</h3>
            <p className="mb-5 mt-1 text-sm leading-7 text-slate-600">{t.home.verifyBody}</p>
            <VerifyForm />
          </div>
        </div>
        <div className={`${WRAP} pb-16 sm:pb-20`}>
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
