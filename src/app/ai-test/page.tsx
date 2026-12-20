import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpenCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  FileStack,
  Fingerprint,
  Languages,
  MonitorPlay,
  MonitorSmartphone,
  QrCode,
  Receipt,
  ScanFace,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import HeroVisual, { MiniQr } from "@/components/ai-test/portal/HeroVisual";
import SampleCertificate from "@/components/ai-test/portal/SampleCertificate";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import VerifyForm from "@/components/ai-test/portal/VerifyForm";
import {
  CtaBand,
  FaqList,
  LevelRows,
  MoreLink,
  NeedList,
  ProgramCard,
  SectionHeading,
} from "@/components/ai-test/portal/marketing";
import { WRAP, primaryLinkClass, secondaryLinkClass } from "@/components/ai-test/portal/styles";
import { getActiveDiplomas, sampleCertificateView, toProgramViews, type ProgramView } from "@/lib/ai-test/catalog";
import type { CertificateView } from "@/lib/ai-test/certificates";
import { LOCALES, LOCALE_INFO, formatDate, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getAllLevels, publicLevels } from "@/lib/ai-test/levels";
import { getPortalBase, getPublicPortalUrl, portalPath } from "@/lib/ai-test/portal-server";
import { SITE_NAME, getSeoContext, jsonLd, portalMetadata } from "@/lib/ai-test/seo";
import { getCurrentStudent } from "@/lib/ai-test/session";
import { getResolvedAiTestSettings, localizedSettingsTexts } from "@/lib/ai-test/settings";

export const dynamic = "force-dynamic";

// Home: test domain par index hota hai (teeno zabanon ke apne address + hreflang).
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDict(locale);
  return portalMetadata({
    locale,
    path: "/",
    title: t.seo.homeTitle,
    description: t.seo.homeDescription,
    index: true,
    absoluteTitle: true,
  });
}

const STEP_ICONS = [UserPlus, Receipt, MonitorPlay, Award];
const CERT_ICONS = [Fingerprint, Languages, FileStack, ShieldCheck];
// Home par sirf chand sawal (baqi /faq par): kya hai, kaise hota hai, kya chahiye, fees, tasdeeq.
const HOME_FAQ = [0, 2, 4, 5, 7];

// Surkhi ke do hisse — pehla jumla gehra, doosra rangeen (admin ka likha matn bhi isi tarah).
function splitHeadline(text: string): [string, string] {
  const clean = text.trim();
  const match = /^(.{4,}?[.،,؛:!؟?—–])\s+(\S.{3,})$/u.exec(clean);
  return match ? [match[1], match[2]] : [clean, ""];
}

// ── "Kyun Kabiliq" ke chhote khaake (sirf sajawat) ──────────────────────────
function ProctorArt({ rec, reviewed }: { rec: string; reviewed: string }) {
  return (
    <div className="relative mb-3 h-28 w-44 shrink-0" aria-hidden>
      <div className="absolute inset-0 overflow-hidden rounded-2xl bg-gradient-to-br from-[#12305a] to-[#0F766E] shadow-lg shadow-slate-900/20">
        <span className="absolute left-1/2 top-[18%] h-9 w-9 -translate-x-1/2 rounded-full bg-white/40" />
        <span className="absolute -bottom-5 left-1/2 h-14 w-24 -translate-x-1/2 rounded-t-full bg-white/30" />
        <span className="absolute start-2.5 top-2.5 flex items-center gap-1.5 rounded-full bg-black/55 px-2 py-1 text-[10px] font-bold leading-none text-white" dir="ltr">
          <i className="kq-pulse h-1.5 w-1.5 rounded-full bg-red-500" />
          {rec}
        </span>
      </div>
      <div className="absolute -bottom-3 -end-3 flex max-w-[11rem] items-center gap-1.5 rounded-xl bg-white px-2.5 py-1.5 text-xs font-bold text-[#0B1F3A] shadow-lg ring-1 ring-slate-900/5">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
          <Check className="h-3 w-3" strokeWidth={3} />
        </span>
        {reviewed}
      </div>
    </div>
  );
}

function CertificateArt({ verified }: { verified: string }) {
  return (
    <div className="relative mb-3 flex h-28 w-44 shrink-0 items-center justify-center" aria-hidden>
      <MiniQr className="h-24 w-24 gap-0.5 rounded-2xl bg-white p-2.5 shadow-lg shadow-slate-900/10 ring-1 ring-slate-200" />
      <div className="absolute -bottom-2 -end-1 flex items-center gap-1.5 rounded-xl bg-white px-2.5 py-1.5 text-xs font-bold text-[#0B1F3A] shadow-lg ring-1 ring-slate-900/5">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
          <Check className="h-3 w-3" strokeWidth={3} />
        </span>
        {verified}
      </div>
      <span className="absolute -top-1 start-0 rounded-lg bg-[#0B1F3A] px-2 py-1 font-mono text-[10px] font-bold text-teal-100 shadow-md" dir="ltr">
        KQ-7F3K-9M2P
      </span>
    </div>
  );
}

function LevelArt() {
  return (
    <div className="mb-3 flex h-28 w-44 shrink-0 flex-col items-center justify-center gap-3" aria-hidden>
      <div className="flex items-end gap-1.5" dir="ltr">
        {[1, 2, 3, 4, 5].map((bar) => (
          <span key={bar} className="w-5 rounded-t-md bg-gradient-to-b from-teal-500 to-[#0B1F3A]" style={{ height: `${10 + bar * 11}px` }} />
        ))}
      </div>
      <div className="flex gap-1.5 text-[11px] font-bold text-[#0B1F3A]">
        <span className="rounded-full bg-white px-2.5 py-1 shadow-sm ring-1 ring-slate-200">اردو</span>
        <span className="rounded-full bg-white px-2.5 py-1 shadow-sm ring-1 ring-slate-200" dir="ltr">
          EN
        </span>
        <span className="rounded-full bg-white px-2.5 py-1 shadow-sm ring-1 ring-slate-200">عربي</span>
      </div>
    </div>
  );
}

export default async function KabiliqHomePage() {
  const [base, locale] = await Promise.all([getPortalBase(), getLocale()]);
  const t = getDict(locale);
  const l = t.landing;
  const rtl = LOCALE_INFO[locale].dir === "rtl";
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  const Chevron = rtl ? ChevronLeft : ChevronRight;
  const to = (path: string) => portalPath(base, path);

  let headline = t.home.headline;
  let loggedIn = false;
  let levels: ReturnType<typeof publicLevels> = [];
  let programs: ProgramView[] = [];
  let sample: CertificateView | null = null;
  let supportEmail = "";
  try {
    const [settings, student, allLevels, diplomas] = await Promise.all([
      getResolvedAiTestSettings(),
      getCurrentStudent(),
      getAllLevels(),
      getActiveDiplomas(),
    ]);
    headline = localizedSettingsTexts(settings, locale).portalTitle;
    supportEmail = settings.resetEmail;
    loggedIn = Boolean(student);
    levels = publicLevels(allLevels, locale);
    programs = toProgramViews(diplomas, locale);
    sample = sampleCertificateView(diplomas, allLevels, await getPublicPortalUrl(settings.testDomain));
  } catch {
    return <SetupMissing />;
  }

  const seo = await getSeoContext();
  const rootUrl = `${seo.origin}${seo.rawBase}/`;
  const logoUrl = `${seo.origin}${seo.rawBase}/icon/512`;
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${rootUrl}#organization`,
      name: SITE_NAME,
      alternateName: "Kabiliq Test",
      url: rootUrl,
      // Google search mein nishan: chaukor PNG (512 × 512), crawl / index ho sakne wala.
      logo: logoUrl,
      image: logoUrl,
      description: getDict("en").seo.homeDescription,
      // Rabte ki maloomat ke baghair Google is "Organization" ko nahi ginta (Rich Results Test se
      // tasdeeq shuda, 2026-12-20). Email wahi jo privacy / FAQ page par pehle se nazar aata hai.
      ...(supportEmail
        ? {
            email: supportEmail,
            contactPoint: {
              "@type": "ContactPoint",
              contactType: "customer support",
              email: supportEmail,
              availableLanguage: ["Urdu", "English", "Arabic"],
            },
          }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${rootUrl}#website`,
      name: SITE_NAME,
      alternateName: ["Kabiliq Test", "kabiliq.com"],
      url: rootUrl,
      inLanguage: LOCALES.map((item) => LOCALE_INFO[item].htmlLang),
      publisher: { "@id": `${rootUrl}#organization` },
    },
  ];

  const [headFirst, headSecond] = splitHeadline(headline);
  const startHref = loggedIn ? to("/dashboard") : to("/guidelines");
  const middleLevel = levels[Math.floor((levels.length - 1) / 2)];
  const fade = "radial-gradient(70% 75% at 72% 40%, #000 8%, transparent 74%)";
  const programLabels = { technical: l.fieldTechnical, medical: l.fieldMedical, more: l.moreTrades };
  const bento = "kq-reveal kq-shadow relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-7";
  const iconTile = "grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#0B1F3A] text-teal-300";

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />

      {/* ── Hero: kya hai + do raaste (test dein / certificate ki tasdeeq) ───────── */}
      <section className="relative isolate overflow-hidden bg-[#FAFCFD]">
        <div
          className="absolute inset-0 -z-10 rtl:-scale-x-100"
          style={{
            backgroundImage:
              "radial-gradient(54rem 34rem at 98% -12%, rgba(20,184,166,.22), transparent 62%), radial-gradient(40rem 26rem at -8% 108%, rgba(224,168,46,.16), transparent 60%), radial-gradient(34rem 22rem at 58% 120%, rgba(56,189,248,.10), transparent 60%)",
          }}
          aria-hidden
        />
        <div className="kq-dots absolute inset-0 -z-10 opacity-70 rtl:-scale-x-100" style={{ maskImage: fade, WebkitMaskImage: fade }} aria-hidden />
        <div className={`${WRAP} grid items-center gap-x-10 gap-y-14 pb-16 pt-10 sm:pt-14 lg:grid-cols-[1.02fr_.98fr] lg:pb-24 lg:pt-20`}>
          <div className="min-w-0">
            <p className="kq-rise inline-flex max-w-full items-center gap-2 rounded-full border border-slate-200 bg-white/85 py-1.5 pe-4 ps-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur sm:text-sm">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-teal-600 text-white">
                <ShieldCheck className="h-3.5 w-3.5" />
              </span>
              <span className="truncate">{t.home.eyebrow}</span>
            </p>
            <h1 className="kq-display kq-h1 kq-rise kq-delay-1 mt-6 text-[#0B1F3A]">
              <span className="block">{headFirst}</span>
              {headSecond && <span className="block text-teal-700">{headSecond}</span>}
            </h1>
            <p className="kq-lead kq-rise kq-delay-2 mt-5 max-w-xl text-slate-600">{t.home.subtitle}</p>
            <div className="kq-rise kq-delay-3 mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href={startHref} className={primaryLinkClass}>
                {loggedIn ? t.home.goAccount : t.home.start} <Arrow className="h-5 w-5" />
              </Link>
              <Link href={to("/verify")} className={secondaryLinkClass}>
                <ShieldCheck className="h-5 w-5 text-teal-700" /> {t.home.verifyCta}
              </Link>
            </div>
            {!loggedIn && (
              <p className="kq-rise kq-delay-3 mt-4 text-sm text-slate-600">
                {t.home.loginPrompt}{" "}
                <Link href={to("/login")} className="kq-link">
                  {t.nav.login}
                </Link>
              </p>
            )}
            <dl className="kq-rise kq-delay-4 mt-10 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-slate-200/80 pt-7 sm:grid-cols-4">
              {t.home.features.map((feature) => (
                <div key={feature.title}>
                  <dt className="kq-display text-xl text-[#0B1F3A]">{feature.title}</dt>
                  <dd className="mt-0.5 text-sm leading-6 text-slate-500">{feature.body}</dd>
                </div>
              ))}
            </dl>
          </div>
          <HeroVisual
            locale={locale}
            title={t.home.certPreviewTitle}
            certify={t.cert.certify}
            name={locale === "en" ? "Muhammad Ali" : "محمد علی"}
            trade={programs[0]?.trades[0] || t.common.tagline}
            level={middleLevel?.name || t.cert.level}
            verified={l.certVerified}
            issued={formatDate(new Date(), locale)}
            issuedLabel={t.cert.issued}
            numberLabel={t.cert.number}
            rec={t.test.rec}
          />
        </div>
      </section>

      {/* ── Tareeqa: 4 qadam + test ke din kya chahiye ───────────────────────────── */}
      <section id="how" className="border-t border-slate-200/70 bg-white">
        <div className={`${WRAP} py-20 sm:py-24`}>
          <SectionHeading eyebrow={l.howEyebrow} title={t.home.howTitle} subtitle={l.howSubtitle} />
          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.home.steps.map((step, index) => {
              const Icon = STEP_ICONS[index] || Award;
              return (
                <li
                  key={step.title}
                  className="kq-reveal group relative flex gap-4 rounded-3xl border border-slate-200/80 bg-[#F7F9FC] p-5 transition duration-300 hover:-translate-y-1 hover:border-teal-300/70 hover:bg-white hover:shadow-[0_22px_44px_-26px_rgba(11,31,58,.35)] sm:block sm:p-6"
                >
                  {/* Mobile: nishan ek taraf, matn saath (kam oonchai); bari screen: upar nishan + bara number. */}
                  <div className="flex shrink-0 flex-col items-center gap-2 sm:flex-row sm:justify-between">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#0B1F3A] text-teal-300 shadow-lg shadow-slate-900/15">
                      <Icon className="h-6 w-6" />
                    </span>
                    <span className="kq-num text-2xl font-bold leading-none text-slate-300 transition group-hover:text-teal-300 sm:text-5xl sm:text-slate-200" dir="ltr">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="kq-display kq-h3 text-[#0B1F3A] sm:mt-5">{step.title}</h3>
                    <p className="kq-prose mt-1 text-slate-600 sm:mt-2">{step.body}</p>
                  </div>
                  {index < t.home.steps.length - 1 && (
                    <span className="absolute -end-6 top-10 z-10 hidden h-8 w-8 place-items-center rounded-full border border-slate-200 bg-white text-slate-400 lg:grid" aria-hidden>
                      <Chevron className="h-4 w-4" />
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
          <div className="mt-5">
            <NeedList title={l.needTitle} items={l.need} />
          </div>
          {!loggedIn && (
            <div className="mt-9 flex justify-center">
              <Link href={to("/guidelines")} className={primaryLinkClass}>
                {l.startCta} <Arrow className="h-5 w-5" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ── Certificate: asal namoona + yahin tasdeeq ────────────────────────────── */}
      <section id="certificate" className="relative isolate overflow-hidden bg-[#0B1F3A] text-white">
        <div
          className="absolute inset-0 -z-10 rtl:-scale-x-100"
          style={{
            backgroundImage:
              "radial-gradient(50rem 34rem at 8% 0%, rgba(20,184,166,.26), transparent 60%), radial-gradient(40rem 30rem at 100% 100%, rgba(184,137,43,.2), transparent 60%)",
          }}
          aria-hidden
        />
        <div className="kq-pattern absolute inset-0 -z-10 opacity-[0.05]" aria-hidden />
        <div className={`${WRAP} grid items-center gap-12 py-20 sm:py-24 lg:grid-cols-[.92fr_1.08fr]`}>
          <div className="min-w-0">
            <SectionHeading eyebrow={l.certEyebrow} title={l.certTitle} subtitle={l.certSubtitle} align="start" tone="dark" />
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {l.certPoints.map((point, index) => {
                const Icon = CERT_ICONS[index] || Check;
                return (
                  <li key={point} className="kq-reveal flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-3.5 text-sm font-semibold leading-6 text-slate-100">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-teal-300">
                      <Icon className="h-5 w-5" />
                    </span>
                    {point}
                  </li>
                );
              })}
            </ul>
            <div className="kq-reveal mt-6 rounded-3xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur sm:p-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
                <ShieldCheck className="h-5 w-5 text-teal-300" /> {t.home.verifyTitle}
              </p>
              <VerifyForm tone="dark" />
            </div>
            <div className="mt-6">
              <MoreLink href={to("/certificate")} rtl={rtl} tone="dark">
                {l.certMore}
              </MoreLink>
            </div>
          </div>
          <div className="kq-reveal relative min-w-0">
            <div className="absolute -inset-6 rounded-[2.5rem] bg-teal-400/15 blur-3xl" aria-hidden />
            <div className="relative rounded-3xl bg-white/[0.06] p-2 ring-1 ring-white/10 sm:p-3">{sample && <SampleCertificate view={sample} />}</div>
          </div>
        </div>
      </section>

      {/* ── Programs + levels (mukhtasar; poori tafseel /programs par) ───────────── */}
      <section id="programs" className="bg-[#F4F7FB]">
        <div className={`${WRAP} py-20 sm:py-24`}>
          <div className="grid gap-x-10 gap-y-12 lg:grid-cols-2">
            {programs.length > 0 && (
              <div className="min-w-0">
                <SectionHeading eyebrow={l.programsEyebrow} title={l.programsTitle} subtitle={l.programsSubtitle} align="start" />
                <ul className="mt-8 grid gap-4">
                  {programs.slice(0, 3).map((program) => (
                    <ProgramCard key={program.id} program={program} labels={programLabels} maxTrades={8} />
                  ))}
                </ul>
              </div>
            )}
            {levels.length > 0 && (
              <div id="levels" className={`min-w-0 ${programs.length > 0 ? "" : "mx-auto w-full max-w-2xl lg:col-span-2"}`}>
                <SectionHeading eyebrow={l.levelsEyebrow} title={l.levelsTitle} subtitle={l.levelsSubtitle} align="start" />
                <div className="mt-8">
                  <LevelRows levels={levels} questions={l.levelQuestions} />
                </div>
              </div>
            )}
          </div>
          <div className="mt-10 flex justify-center">
            <MoreLink href={to("/programs")} rtl={rtl}>
              {l.programsAll}
            </MoreLink>
          </div>
        </div>
      </section>

      {/* ── Kyun Kabiliq ─────────────────────────────────────────────────────────── */}
      <section id="why" className="border-t border-slate-200/70 bg-white">
        <div className={`${WRAP} py-20 sm:py-24`}>
          <SectionHeading eyebrow={l.whyEyebrow} title={l.whyTitle} subtitle={l.whySubtitle} />
          <ul className="mt-12 grid gap-4 lg:grid-cols-3">
            <li className={`${bento} lg:col-span-2`}>
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-md">
                  <span className={iconTile}>
                    <ScanFace className="h-6 w-6" />
                  </span>
                  <h3 className="kq-display kq-h3 mt-5 text-[#0B1F3A]">{l.why[2].title}</h3>
                  <p className="kq-prose mt-2 text-slate-600">{l.why[2].body}</p>
                </div>
                <ProctorArt rec={t.test.rec} reviewed={l.trust[1]} />
              </div>
            </li>
            <li className={bento}>
              <span className={iconTile}>
                <Sparkles className="h-6 w-6" />
              </span>
              <h3 className="kq-display kq-h3 mt-5 text-[#0B1F3A]">{l.why[1].title}</h3>
              <p className="kq-prose mt-2 text-slate-600">{l.why[1].body}</p>
            </li>
            <li className={bento}>
              <span className={iconTile}>
                <BookOpenCheck className="h-6 w-6" />
              </span>
              <h3 className="kq-display kq-h3 mt-5 text-[#0B1F3A]">{l.why[0].title}</h3>
              <p className="kq-prose mt-2 text-slate-600">{l.why[0].body}</p>
            </li>
            <li className={`${bento} lg:col-span-2`}>
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-md">
                  <span className={iconTile}>
                    <QrCode className="h-6 w-6" />
                  </span>
                  <h3 className="kq-display kq-h3 mt-5 text-[#0B1F3A]">{l.why[4].title}</h3>
                  <p className="kq-prose mt-2 text-slate-600">{l.why[4].body}</p>
                </div>
                <CertificateArt verified={l.certVerified} />
              </div>
            </li>
            <li className={`${bento} lg:col-span-2`}>
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-md">
                  <span className={iconTile}>
                    <BadgeCheck className="h-6 w-6" />
                  </span>
                  <h3 className="kq-display kq-h3 mt-5 text-[#0B1F3A]">{l.why[3].title}</h3>
                  <p className="kq-prose mt-2 text-slate-600">{l.why[3].body}</p>
                </div>
                <LevelArt />
              </div>
            </li>
            <li className={bento}>
              <span className={iconTile}>
                <MonitorSmartphone className="h-6 w-6" />
              </span>
              <h3 className="kq-display kq-h3 mt-5 text-[#0B1F3A]">{l.why[5].title}</h3>
              <p className="kq-prose mt-2 text-slate-600">{l.why[5].body}</p>
            </li>
          </ul>
        </div>
      </section>

      {/* ── Chand sawal (tamam /faq par) ─────────────────────────────────────────── */}
      <section id="faq" className="bg-[#F4F7FB]">
        <div className={`${WRAP} grid gap-x-12 gap-y-8 py-20 sm:py-24 lg:grid-cols-[.8fr_1.2fr]`}>
          <div>
            <SectionHeading eyebrow={l.faqEyebrow} title={l.faqTitle} subtitle={t.pages.faq.subtitle} align="start" />
            <div className="mt-6">
              <MoreLink href={to("/faq")} rtl={rtl}>
                {l.faqAll}
              </MoreLink>
            </div>
          </div>
          <FaqList items={HOME_FAQ.map((index) => l.faq[index]).filter(Boolean)} />
        </div>
      </section>

      {/* ── Aakhri dawat ─────────────────────────────────────────────────────────── */}
      <CtaBand
        rtl={rtl}
        title={l.finalTitle}
        body={l.finalBody}
        primary={loggedIn ? { href: to("/dashboard"), label: t.home.goAccount } : { href: to("/guidelines"), label: t.home.start }}
        secondary={{ href: to("/verify"), label: t.home.verifyCta }}
      />

      {/* ── Mobile: neeche chipka hua button (thora scroll karne par) ────────────── */}
      {!loggedIn && (
        <div className="kq-dock pointer-events-none sticky bottom-0 z-30 -mt-[4.5rem] h-[4.5rem] sm:hidden">
          <div className="pointer-events-auto mx-3 flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 p-1.5 shadow-2xl shadow-slate-900/25 backdrop-blur">
            <Link href={to("/guidelines")} className={`${primaryLinkClass} min-w-0 flex-1 !px-4`}>
              <span className="truncate">{t.home.start}</span> <Arrow className="h-5 w-5 shrink-0" />
            </Link>
            <Link
              href={to("/verify")}
              aria-label={t.home.verifyCta}
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-slate-100 text-teal-700 transition hover:bg-slate-200"
            >
              <ShieldCheck className="h-5 w-5" />
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
