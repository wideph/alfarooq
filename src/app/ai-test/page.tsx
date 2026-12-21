import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpenCheck,
  Check,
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
import { Rosette } from "@/components/ai-test/portal/guilloche";
import HeroVisual from "@/components/ai-test/portal/HeroVisual";
import { CountUp } from "@/components/ai-test/portal/Motion";
import SampleShowcase from "@/components/ai-test/portal/SampleShowcase";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import TradeFinder from "@/components/ai-test/portal/TradeFinder";
import VerifyForm from "@/components/ai-test/portal/VerifyForm";
import {
  CtaBand,
  FaqList,
  LevelNotes,
  LevelRows,
  MoreLink,
  NeedList,
  ProgramLedger,
  SectionHeading,
  Ticker,
} from "@/components/ai-test/portal/marketing";
import { WRAP, goldLinkClass, onDarkSecondaryLinkClass, primaryLinkClass } from "@/components/ai-test/portal/styles";
import {
  countTrades,
  finderSuggestions,
  getActiveDiplomas,
  sampleCertificateView,
  tickerTrades,
  toProgramViews,
  type FinderSuggestion,
  type ProgramView,
} from "@/lib/ai-test/catalog";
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
// "Kyun Kabiliq" ke 6 nukte (dictionary ki tarteeb mein).
const WHY_ICONS = [BookOpenCheck, Sparkles, ScanFace, BadgeCheck, QrCode, MonitorSmartphone];
// Home par sirf chand sawal (baqi /faq par): kya hai, kaise hota hai, kya chahiye, fees, tasdeeq.
const HOME_FAQ = [0, 2, 4, 5, 7];

// Surkhi ke do hisse — pehla jumla safed, doosra sunehri (admin ka likha matn bhi isi tarah).
function splitHeadline(text: string): [string, string] {
  const clean = text.trim();
  const match = /^(.{4,}?[.،,؛:!؟?—–])\s+(\S.{3,})$/u.exec(clean);
  return match ? [match[1], match[2]] : [clean, ""];
}

export default async function KabiliqHomePage() {
  const [base, locale] = await Promise.all([getPortalBase(), getLocale()]);
  const t = getDict(locale);
  const l = t.landing;
  const rtl = LOCALE_INFO[locale].dir === "rtl";
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  const to = (path: string) => portalPath(base, path);

  let headline = t.home.headline;
  let loggedIn = false;
  let levels: ReturnType<typeof publicLevels> = [];
  let programs: ProgramView[] = [];
  let sample: CertificateView | null = null;
  let supportEmail = "";
  let totalTrades = 0;
  let suggestions: FinderSuggestion[] = [];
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
    totalTrades = countTrades(diplomas);
    suggestions = finderSuggestions(diplomas, locale);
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
  const stats = [
    { value: programs.length, label: t.home.stats[0] },
    { value: totalTrades, label: t.home.stats[1] },
    { value: levels.length, label: t.home.stats[2] },
    { value: LOCALES.length, label: t.home.stats[3] },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />

      {/* ── Hero: kya hai + do raaste (test dein / certificate ki tasdeeq) + apna shoba talash ──── */}
      <section className="kq-ink z-10">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
          <Rosette className="kq-spin-slow absolute end-[-15rem] top-1/2 -mt-[27rem] hidden w-[54rem] text-[#E3B755] opacity-[0.26] lg:block" />
          <Rosette small className="kq-spin-rev absolute -bottom-52 -start-44 w-[30rem] text-teal-300 opacity-[0.1]" />
        </div>
        <div className={`${WRAP} grid items-center gap-x-8 gap-y-10 pb-9 pt-8 lg:grid-cols-[1.04fr_.96fr] lg:pb-8 lg:pt-7`}>
          <div className="min-w-0">
            <p className="kq-eyebrow kq-rise text-[#E3B755]">{t.home.eyebrow}</p>
            <h1 className="kq-display kq-h1 kq-rise kq-delay-1 mt-3 text-white">
              <span className="block">{headFirst}</span>
              {headSecond && <span className="kq-gold-text block">{headSecond}</span>}
            </h1>
            <p className="kq-lead kq-rise kq-delay-2 mt-3 max-w-xl text-slate-300">{t.home.subtitle}</p>
            <div className="kq-rise kq-delay-3 mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href={startHref} className={goldLinkClass}>
                {loggedIn ? t.home.goAccount : t.home.start} <Arrow className="h-5 w-5" />
              </Link>
              <Link href={to("/verify")} className={onDarkSecondaryLinkClass}>
                <ShieldCheck className="h-5 w-5 text-[#E3B755]" /> {t.home.verifyCta}
              </Link>
            </div>
            {!loggedIn && totalTrades > 0 && (
              <div className="kq-rise kq-delay-4 relative z-20 mt-4 max-w-xl">
                <TradeFinder total={totalTrades} suggestions={suggestions} />
              </div>
            )}
          </div>
          <HeroVisual
            locale={locale}
            title={t.home.certPreviewTitle}
            certify={t.cert.certify}
            name={locale === "en" ? "Muhammad Ali" : "محمد علی"}
            trade={sample.texts[locale].technology || t.common.tagline}
            level={middleLevel?.name || t.cert.level}
            verified={l.certVerified}
            issued={formatDate(new Date(), locale)}
            issuedLabel={t.cert.issued}
            numberLabel={t.cert.number}
            rec={t.test.rec}
          />
        </div>
        {/* Ginti: programs, technologies, levels, zabanen */}
        <div className="border-t border-white/10">
          <dl className={`${WRAP} grid grid-cols-2 gap-x-4 gap-y-4 py-4 sm:grid-cols-4`}>
            {stats.map((item, index) => (
              <div key={item.label} className={`flex items-baseline gap-2.5 ${index > 0 ? "sm:border-s sm:border-white/10 sm:ps-6" : ""}`}>
                <dd className="kq-num text-[2rem] leading-none text-[#F3DC96] sm:text-[2.4rem]">
                  <CountUp value={item.value} />
                </dd>
                <dt className="text-sm font-semibold text-slate-300">{item.label}</dt>
              </div>
            ))}
          </dl>
        </div>
        <Ticker items={tickerTrades(programs)} />
      </section>

      {/* ── Tareeqa: 4 qadam + test ke din kya chahiye ───────────────────────────── */}
      <section id="how" className="kq-paper">
        <div className={`${WRAP} py-14 sm:py-16`}>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading eyebrow={l.howEyebrow} title={t.home.howTitle} subtitle={l.howSubtitle} align="start" />
            {!loggedIn && (
              <Link href={to("/guidelines")} className={`${primaryLinkClass} kq-reveal shrink-0 self-start lg:self-auto`}>
                {l.startCta} <Arrow className="h-5 w-5" />
              </Link>
            )}
          </div>
          <ol className="mt-8 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {t.home.steps.map((step, index) => {
              const Icon = STEP_ICONS[index] || Award;
              return (
                <li
                  key={step.title}
                  className="kq-reveal kq-marks group relative flex gap-4 rounded-2xl border border-[#E4DDCC] bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-[#E3B755] hover:shadow-[0_24px_44px_-28px_rgba(11,31,58,.45)] sm:block sm:p-6"
                >
                  {/* Mobile: hindsa ek taraf, matn saath (kam oonchai); bari screen: upar hindsa + nishan. */}
                  <div className="flex shrink-0 flex-col items-center sm:flex-row sm:items-start sm:justify-between">
                    <span className="kq-num text-[2.9rem] leading-[0.85] text-[#0B1F3A] sm:text-[3.6rem]" dir="ltr">
                      {index + 1}
                    </span>
                    <span className="mt-3 block h-0.5 w-8 rounded-full bg-[#E3B755] sm:hidden" aria-hidden />
                    <span className="hidden h-11 w-11 place-items-center rounded-full bg-[#0B1F3A] text-[#E3B755] transition duration-300 group-hover:bg-[#E3B755] group-hover:text-[#0B1F3A] sm:grid">
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="mt-3 hidden h-0.5 w-10 rounded-full bg-[#E3B755] sm:block" aria-hidden />
                    <h3 className="kq-display kq-h3 text-[#0B1F3A] sm:mt-3">{step.title}</h3>
                    <p className="kq-prose mt-1 text-[0.95rem] text-slate-600 sm:mt-1.5">{step.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="mt-3.5">
            <NeedList title={l.needTitle} items={l.need} />
          </div>
        </div>
      </section>

      {/* ── Programs: talash + fehrist (poori tafseel /programs par) ─────────────── */}
      {programs.length > 0 && (
        <section id="programs" className="kq-paper-2 border-y border-[#E4DDCC]">
          <div className={`${WRAP} grid gap-x-12 gap-y-8 py-14 sm:py-16 lg:grid-cols-[.8fr_1.2fr] lg:items-start`}>
            <div className="min-w-0 lg:sticky lg:top-24">
              <SectionHeading eyebrow={l.programsEyebrow} title={l.programsTitle} subtitle={l.programsSubtitle} align="start" />
              <div className="kq-reveal relative z-20 mt-6">
                <TradeFinder total={totalTrades} tone="light" target={loggedIn ? "/programs" : "/guidelines"} suggestions={suggestions} />
              </div>
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
                <MoreLink href={to("/programs")} rtl={rtl}>
                  {l.programsAll}
                </MoreLink>
                <MoreLink href={to("/outline")} rtl={rtl}>
                  {t.outline.allOutlines}
                </MoreLink>
              </div>
            </div>
            <ProgramLedger programs={programs} href={to("/programs")} rtl={rtl} count={t.finder.count} />
          </div>
        </section>
      )}

      {/* ── Levels: paanch "note" ────────────────────────────────────────────────── */}
      {levels.length > 0 && (
        <section id="levels" className="kq-paper">
          <div className={`${WRAP} grid gap-x-12 gap-y-8 py-14 sm:py-16 lg:grid-cols-[.72fr_1.28fr] lg:items-center`}>
            <div className="min-w-0">
              <SectionHeading eyebrow={l.levelsEyebrow} title={l.levelsTitle} subtitle={l.levelsSubtitle} align="start" />
              <p className="kq-reveal mt-4 text-sm text-slate-500">{l.levelLegend}</p>
              <p className="kq-reveal mt-4 border-s-2 border-[#E3B755] ps-3 text-sm leading-7 text-slate-600">
                {t.outline.indexSubtitle} {t.outline.points[2]}
              </p>
              <div className="mt-3">
                <MoreLink href={to("/outline")} rtl={rtl}>
                  {t.outline.allOutlines}
                </MoreLink>
              </div>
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

      {/* ── Certificate: asal namoona (teeno zabanen) + yahin tasdeeq ────────────── */}
      <section id="certificate" className="kq-ink">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
          <Rosette className="kq-spin-rev absolute start-[-16rem] top-1/2 -mt-[25rem] w-[50rem] text-[#E3B755] opacity-[0.14]" />
        </div>
        <div className={`${WRAP} grid items-center gap-x-12 gap-y-10 py-14 sm:py-16 lg:grid-cols-[.9fr_1.1fr]`}>
          <div className="min-w-0">
            <SectionHeading eyebrow={l.certEyebrow} title={l.certTitle} subtitle={l.certSubtitle} align="start" tone="dark" />
            <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {l.certPoints.map((point, index) => {
                const Icon = CERT_ICONS[index] || Check;
                return (
                  <li key={point} className="kq-reveal flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-sm font-semibold leading-6 text-slate-100">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#E3B755]/15 text-[#F3DC96]">
                      <Icon className="h-[1.1rem] w-[1.1rem]" />
                    </span>
                    {point}
                  </li>
                );
              })}
            </ul>
            <div className="kq-reveal mt-5 rounded-2xl border border-[#E3B755]/30 bg-white/[0.05] p-4 sm:p-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
                <ShieldCheck className="h-5 w-5 text-[#E3B755]" /> {t.home.verifyTitle}
              </p>
              <VerifyForm tone="dark" />
            </div>
            <div className="mt-5">
              <MoreLink href={to("/certificate")} rtl={rtl} tone="dark">
                {l.certMore}
              </MoreLink>
            </div>
          </div>
          <div className="kq-reveal min-w-0">
            <SampleShowcase view={sample} hint={t.pages.certificate.sampleHint} label={t.common.language} lazy />
          </div>
        </div>
      </section>

      {/* ── Kyun Kabiliq ─────────────────────────────────────────────────────────── */}
      <section id="why" className="kq-paper">
        <div className={`${WRAP} py-14 sm:py-16`}>
          <SectionHeading eyebrow={l.whyEyebrow} title={l.whyTitle} subtitle={l.whySubtitle} />
          <ul className="mt-9 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {l.why.map((item, index) => {
              const Icon = WHY_ICONS[index] || BadgeCheck;
              return (
                <li key={item.title} className="kq-reveal flex gap-4 rounded-2xl border border-[#E4DDCC] bg-white p-5 transition duration-300 hover:border-[#E3B755]">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#0B1F3A] text-[#E3B755]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="kq-display kq-h3 text-[#0B1F3A]">{item.title}</h3>
                    <p className="kq-prose mt-1.5 text-[0.95rem] text-slate-600">{item.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ── Chand sawal (tamam /faq par) ─────────────────────────────────────────── */}
      <section id="faq" className="kq-paper-2 border-t border-[#E4DDCC]">
        <div className={`${WRAP} grid gap-x-12 gap-y-8 py-14 sm:py-16 lg:grid-cols-[.8fr_1.2fr]`}>
          <div>
            <SectionHeading eyebrow={l.faqEyebrow} title={l.faqTitle} subtitle={t.pages.faq.subtitle} align="start" />
            <div className="mt-5">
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
        background="kq-paper-2"
        title={l.finalTitle}
        body={l.finalBody}
        primary={loggedIn ? { href: to("/dashboard"), label: t.home.goAccount } : { href: to("/guidelines"), label: t.home.start }}
        secondary={{ href: to("/verify"), label: t.home.verifyCta }}
      />

      {/* ── Mobile: neeche chipka hua button (thora scroll karne par) ────────────── */}
      {!loggedIn && (
        <div className="kq-dock pointer-events-none sticky bottom-0 z-30 -mt-[4.5rem] h-[4.5rem] sm:hidden">
          <div className="pointer-events-auto mx-3 flex items-center gap-2 rounded-full border border-white/15 bg-[#06111F]/95 p-1.5 shadow-2xl shadow-black/50 backdrop-blur">
            <Link href={to("/guidelines")} className={`${goldLinkClass} min-w-0 flex-1 !px-4`}>
              <span className="truncate">{t.home.start}</span> <Arrow className="h-5 w-5 shrink-0" />
            </Link>
            <Link
              href={to("/verify")}
              aria-label={t.home.verifyCta}
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10 text-[#E3B755] transition hover:bg-white/20"
            >
              <ShieldCheck className="h-5 w-5" />
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
