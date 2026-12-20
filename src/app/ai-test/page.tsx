import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpenCheck,
  Check,
  ChevronDown,
  FileStack,
  Fingerprint,
  Globe2,
  GraduationCap,
  IdCard,
  Languages,
  Layers,
  MonitorPlay,
  MonitorSmartphone,
  QrCode,
  Receipt,
  Scale,
  ScanFace,
  ShieldCheck,
  UserPlus,
  Video,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import Logo from "@/components/ai-test/portal/Logo";
import SampleCertificate from "@/components/ai-test/portal/SampleCertificate";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import { heroPrimaryLinkClass, primaryLinkClass } from "@/components/ai-test/portal/styles";
import type { CertificateView } from "@/lib/ai-test/certificates";
import { hasArabicScript, pickName, pickText } from "@/lib/ai-test/content";
import { LOCALES, LOCALE_INFO, formatDate, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getAllLevels, levelNames, publicLevels } from "@/lib/ai-test/levels";
import { getPortalBase, getPublicPortalUrl, portalPath } from "@/lib/ai-test/portal-server";
import { SITE_NAME, absoluteUrl, getSeoContext, jsonLd, portalMetadata } from "@/lib/ai-test/seo";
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

const FEATURE_ICONS = [Layers, Globe2, Video, BadgeCheck];
const STEP_ICONS = [UserPlus, Receipt, MonitorPlay, Award];
const WHY_ICONS = [BookOpenCheck, Fingerprint, ScanFace, Languages, QrCode, MonitorSmartphone];
const CERT_ICONS = [Fingerprint, Languages, FileStack, ShieldCheck];

function SectionHeading({
  eyebrow,
  title,
  subtitle,
  center = true,
  light = false,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  center?: boolean;
  light?: boolean;
}) {
  return (
    <div className={`kq-reveal ${center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}`}>
      <p className={`kq-eyebrow ${light ? "text-teal-200" : "text-teal-700"}`}>{eyebrow}</p>
      <h2 className={`kq-display kq-h2 mt-3 ${light ? "text-white" : "text-[#0B1F3A]"}`}>{title}</h2>
      {subtitle && <p className={`kq-lead mt-3 ${light ? "text-slate-300" : "text-slate-600"}`}>{subtitle}</p>}
    </div>
  );
}

// Hero ka certificate (HTML — foran dikhta hai; asal design ki choti shakl: gehri patti,
// sunehri mohr, QR, unwan, naam). Size container ke mutabiq (cqw) — mobile par bhi wahi tanasub.
function HeroCertificate({
  locale,
  title,
  certify,
  name,
  trade,
  level,
  verified,
  issued,
  issuedLabel,
  numberLabel,
}: {
  locale: "ur" | "en" | "ar";
  title: string;
  certify: string;
  name: string;
  trade: string;
  level: string;
  verified: string;
  issued: string;
  issuedLabel: string;
  numberLabel: string;
}) {
  const english = locale === "en";
  const [first, ...rest] = title.toUpperCase().split(" ");
  const serif = "font-[family-name:var(--font-cert-serif)]";
  const display = "font-[family-name:var(--font-cert-display)]";
  return (
    <div className="kq-rise kq-delay-3 relative mx-auto w-full max-w-[36rem] px-2 sm:px-0" aria-hidden>
      <div className="absolute -inset-6 rounded-[3rem] bg-teal-400/15 blur-3xl" />
      <div className="kq-float relative">
        <div className="absolute inset-0 translate-x-3 translate-y-4 rotate-[3deg] rounded-xl bg-white/10 ring-1 ring-white/15 sm:translate-x-5 sm:translate-y-6" />
        <div className="relative flex aspect-[1754/1240] -rotate-[1.5deg] overflow-hidden rounded-xl bg-[#FFFEFA] shadow-2xl shadow-black/50 ring-1 ring-[#B8892B]/70 [container-type:inline-size]">
          {/* Gehri patti */}
          <div className="relative flex w-[24.5%] shrink-0 flex-col items-center justify-between bg-gradient-to-b from-[#0B1F3A] via-[#0A2742] to-[#081A31] py-[5cqw] text-white">
            <div className="kq-pattern absolute inset-0 opacity-[0.14]" />
            <div className="relative flex flex-col items-center gap-[1cqw]">
              <Logo className="h-[6.4cqw] w-[6.4cqw]" />
              <span className={`${display} text-[2.1cqw] font-bold tracking-[0.32em] text-white`} dir="ltr">
                KABILIQ
              </span>
            </div>
            <div className="relative grid h-[13.5cqw] w-[13.5cqw] place-items-center rounded-full bg-gradient-to-br from-[#F0D58A] via-[#C99A36] to-[#8A6118] shadow-lg shadow-black/40">
              <span className="grid h-[84%] w-[84%] place-items-center rounded-full bg-[#0A2038] ring-1 ring-[#E9C46A]">
                <span className="grid h-[68%] w-[68%] place-items-center rounded-full bg-gradient-to-br from-[#F7E3A1] via-[#C99A36] to-[#8A6118]">
                  <Check className="h-[58%] w-[58%] text-white" strokeWidth={3.5} />
                </span>
              </span>
            </div>
            <div className="relative grid h-[11cqw] w-[11cqw] grid-cols-7 gap-px rounded-[1cqw] bg-white p-[1cqw] shadow-lg shadow-black/40">
              {Array.from({ length: 49 }).map((_, index) => {
                const row = Math.floor(index / 7);
                const col = index % 7;
                const corner = (row < 2 && col < 2) || (row < 2 && col > 4) || (row > 4 && col < 2);
                return <span key={index} className={corner || (index * 7 + row) % 3 === 0 ? "bg-[#0B1F3A]" : "bg-transparent"} />;
              })}
            </div>
          </div>
          {/* Kaghaz */}
          <div className="relative flex flex-1 flex-col items-center px-[5cqw] pb-[4.5cqw] pt-[5.5cqw] text-center">
            <div className="pointer-events-none absolute inset-[3.2cqw] rounded-[0.4cqw] border border-[#0B1F3A]/70" />
            <div className="pointer-events-none absolute inset-[4.4cqw] rounded-[0.3cqw] border border-[#B8892B]/70" />
            {english ? (
              <>
                <p className={`${display} text-[6.3cqw] font-bold leading-none tracking-[0.1em] text-[#0B1F3A]`}>{first}</p>
                <p className={`${display} mt-[1cqw] text-[2.1cqw] font-bold leading-none tracking-[0.42em] text-[#9C6F1E]`}>{rest.join(" ")}</p>
              </>
            ) : (
              <p className="kq-display text-[5.4cqw] text-[#0B1F3A]" style={{ lineHeight: 1.5 }}>
                {title}
              </p>
            )}
            <div className="mt-[1.6cqw] flex w-[38%] items-center gap-[1cqw] text-[#B8892B]">
              <span className="h-px flex-1 bg-current" />
              <span className="h-[1cqw] w-[1cqw] rotate-45 bg-current" />
              <span className="h-px flex-1 bg-current" />
            </div>
            <p className={`mt-[1.6cqw] text-[2cqw] italic text-slate-600 ${english ? serif : ""}`}>{certify}</p>
            <p
              className={english ? `${serif} mt-[0.4cqw] text-[7cqw] font-bold italic leading-tight text-[#0B1F3A]` : "kq-display mt-[0.4cqw] text-[6.2cqw] text-[#0B1F3A]"}
              style={english ? undefined : { lineHeight: 1.55 }}
            >
              {name}
            </p>
            <div className="h-[0.3cqw] w-[46%] rounded-full bg-gradient-to-r from-transparent via-[#B8892B] to-transparent" />
            <p
              className={english ? `${serif} mt-[2cqw] text-[3.7cqw] font-bold leading-tight text-[#0F5F59]` : "kq-display mt-[1.4cqw] text-[3.4cqw] text-[#0F5F59]"}
              style={english ? undefined : { lineHeight: 1.6 }}
            >
              {trade}
            </p>
            <span className="mt-[1.4cqw] rounded-full bg-[#0B1F3A] px-[2.4cqw] py-[0.6cqw] text-[1.7cqw] font-bold text-[#F7E3A1] ring-1 ring-inset ring-[#E9C46A]/70">
              {level}
            </span>
            <div className="mt-auto flex w-full items-end justify-between gap-[2cqw] px-[1cqw]">
              <div className="w-[30%]">
                <p className="text-[1.9cqw] font-bold text-[#0B1F3A]">{issued}</p>
                <div className="my-[0.5cqw] h-px bg-[#0B1F3A]/50" />
                <p className="text-[1.25cqw] font-semibold uppercase tracking-wider text-slate-500 rtl:tracking-normal">{issuedLabel}</p>
              </div>
              <div className="grid h-[8.5cqw] w-[8.5cqw] -rotate-6 place-items-center rounded-full border-[0.35cqw] border-[#0B1F3A]/85">
                <span className="grid h-[82%] w-[82%] place-items-center rounded-full border border-[#0B1F3A]/70 font-[family-name:var(--font-inter)] text-[3.2cqw] font-black leading-none text-[#0B1F3A]">
                  K
                </span>
              </div>
              <div className="w-[30%]">
                <p className="font-mono text-[1.55cqw] font-bold text-[#0B1F3A]" dir="ltr">
                  KQ-7F3K-9M2P-4XQA
                </p>
                <div className="my-[0.5cqw] h-px bg-[#0B1F3A]/50" />
                <p className="text-[1.25cqw] font-semibold uppercase tracking-wider text-slate-500 rtl:tracking-normal">{numberLabel}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="kq-float-slow absolute -end-1 -top-4 flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-xs font-bold text-[#0B1F3A] shadow-xl shadow-black/30 sm:-end-6 sm:-top-5 sm:px-3.5 sm:py-2.5 sm:text-sm">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-500 text-white sm:h-7 sm:w-7">
          <Check className="h-4 w-4" strokeWidth={3} />
        </span>
        {verified}
      </div>
    </div>
  );
}

export default async function KabiliqHomePage() {
  const [base, locale] = await Promise.all([getPortalBase(), getLocale()]);
  const t = getDict(locale);
  const l = t.landing;
  const Arrow = LOCALE_INFO[locale].dir === "rtl" ? ArrowLeft : ArrowRight;

  let instructions: Array<{ id: string; text: string }> = [];
  let headline = t.home.headline;
  let loggedIn = false;
  let levels: ReturnType<typeof publicLevels> = [];
  let programs: Array<{ id: string; name: string; trades: string[] }> = [];
  let sample: CertificateView | null = null;
  try {
    const [rows, settings, student, allLevels, diplomas] = await Promise.all([
      prisma.aiTestInstruction.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true, text: true, i18n: true },
      }),
      getResolvedAiTestSettings(),
      getCurrentStudent(),
      getAllLevels(),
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
            select: { name: true, i18n: true },
          },
        },
      }),
    ]);
    instructions = rows.map((row) => ({ id: row.id, text: pickText(row.text, row.i18n, locale, "text") }));
    headline = localizedSettingsTexts(settings, locale).portalTitle;
    loggedIn = Boolean(student);
    levels = publicLevels(allLevels, locale);
    const active = diplomas.filter((item) => item.technologies.length > 0);
    programs = active.map((item) => ({
      id: item.id,
      name: pickName(item.name, item.i18n, locale),
      trades: item.technologies.map((tech) => pickName(tech.name, tech.i18n, locale)),
    }));

    // Namoone ka certificate: pehla diploma / technology aur darmiyani level (teeno zabanon mein).
    const firstDiploma = active[0];
    const firstTrade = firstDiploma?.technologies[0];
    const middle = allLevels.filter((item) => item.isActive)[Math.floor((levels.length - 1) / 2)];
    const names = middle ? levelNames(middle) : null;
    const texts = {} as CertificateView["texts"];
    for (const item of LOCALES) {
      texts[item] = {
        diploma: firstDiploma ? pickName(firstDiploma.name, firstDiploma.i18n, item) : "",
        technology: firstTrade ? pickName(firstTrade.name, firstTrade.i18n, item) : getDict(item).common.tagline,
        level: names?.[item] || "",
      };
    }
    sample = {
      code: "KQ-0000-0000-0000",
      status: "valid",
      issuedAt: new Date().toISOString(),
      holderName: "Muhammad Ali",
      fatherName: "Muhammad Aslam",
      holderNameNative: "محمد علی",
      fatherNameNative: "محمد اسلم",
      level: middle?.level ?? null,
      texts,
      verifyUrl: `${await getPublicPortalUrl(settings.testDomain)}/verify`,
      sample: true,
    };
  } catch {
    return <SetupMissing />;
  }

  const seo = await getSeoContext();
  const homeUrl = absoluteUrl(seo, locale, "/");
  const rootUrl = absoluteUrl(seo, "ur", "/");
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${rootUrl}#organization`,
      name: SITE_NAME,
      url: rootUrl,
      logo: `${seo.origin}${seo.rawBase}/icon/512`,
      description: getDict("en").seo.homeDescription,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${rootUrl}#website`,
      name: SITE_NAME,
      alternateName: [t.common.testName],
      url: homeUrl,
      inLanguage: LOCALE_INFO[locale].htmlLang,
      publisher: { "@id": `${rootUrl}#organization` },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: LOCALE_INFO[locale].htmlLang,
      mainEntity: l.faq.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
  ];

  const startHref = loggedIn ? portalPath(base, "/dashboard") : "#guidelines";
  const card =
    "kq-reveal rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5";
  const iconTile = (children: ReactNode) => (
    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-teal-50 to-teal-100 text-teal-700 ring-1 ring-teal-600/10">
      {children}
    </span>
  );
  const fade = "radial-gradient(75% 80% at 70% 30%, #000 10%, transparent 78%)";

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden bg-[#0B1F3A] text-white">
        <div
          className="absolute inset-0 -z-10"
          style={{
            backgroundImage:
              "radial-gradient(60rem 38rem at 88% -12%, rgba(20,184,166,.30), transparent 62%), radial-gradient(44rem 30rem at -8% 112%, rgba(184,137,43,.18), transparent 60%), linear-gradient(180deg, #0B1F3A 0%, #0A1B33 100%)",
          }}
          aria-hidden
        />
        <div className="kq-pattern absolute inset-0 -z-10 opacity-[0.07]" style={{ maskImage: fade, WebkitMaskImage: fade }} aria-hidden />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-28 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.12fr_.88fr] lg:pb-36 lg:pt-24">
          <div>
            <span className="kq-rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-semibold text-teal-100 backdrop-blur sm:text-sm">
              <ShieldCheck className="h-4 w-4 text-teal-300" />
              <span className="max-sm:hidden">{t.common.testName}</span>
              <span className="h-1 w-1 rounded-full bg-teal-300/70 max-sm:hidden" />
              {t.home.eyebrow}
            </span>
            <h1 className="kq-display kq-h1 kq-rise kq-delay-1 mt-6 text-white">{headline}</h1>
            <p className="kq-lead kq-rise kq-delay-2 mt-5 max-w-xl text-slate-300">{t.home.subtitle}</p>
            <div className="kq-rise kq-delay-3 mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href={startHref} className={heroPrimaryLinkClass}>
                {loggedIn ? t.home.goAccount : t.home.start} <Arrow className="h-5 w-5" />
              </Link>
              {!loggedIn && (
                <Link
                  href={portalPath(base, "/login")}
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-white/20 bg-white/[0.03] px-6 py-3 text-base font-semibold text-white transition hover:bg-white/10"
                >
                  {t.home.haveAccount}
                </Link>
              )}
            </div>
            <ul className="kq-rise kq-delay-4 mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-300">
              {l.trust.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-teal-400/20 text-teal-300">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <HeroCertificate
            locale={locale}
            title={t.home.certPreviewTitle}
            certify={t.cert.certify}
            name={locale === "en" ? "Muhammad Ali" : "محمد علی"}
            trade={programs[0]?.trades[0] || t.common.tagline}
            level={levels[Math.floor((levels.length - 1) / 2)]?.name || t.cert.level}
            verified={l.certVerified}
            issued={formatDate(new Date(), locale)}
            issuedLabel={t.cert.issued}
            numberLabel={t.cert.number}
          />
        </div>
      </section>

      {/* ── Aham khususiyaat (hero par charhi hui patti) ─────── */}
      <section className="relative z-10 mx-auto -mt-16 max-w-6xl px-4 sm:px-6" aria-label={l.whyTitle}>
        <ul className="kq-rise kq-delay-4 grid grid-cols-2 overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5 lg:grid-cols-4">
          {t.home.features.map((feature, index) => {
            const Icon = FEATURE_ICONS[index] || BadgeCheck;
            return (
              <li
                key={feature.title}
                className="flex flex-col items-center gap-3 border-slate-100 p-5 text-center sm:flex-row sm:items-start sm:gap-3.5 sm:p-6 sm:text-start max-lg:[&:nth-child(-n+2)]:border-b max-lg:[&:nth-child(odd)]:border-e lg:[&:not(:last-child)]:border-e"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#0B1F3A] text-teal-300">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="kq-display text-lg text-[#0B1F3A]">{feature.title}</p>
                  <p className="mt-0.5 text-sm leading-6 text-slate-500">{feature.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── Kyun Kabiliq ─────────────────────────────────────── */}
      <section id="why" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeading eyebrow={l.whyEyebrow} title={l.whyTitle} subtitle={l.whySubtitle} />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {l.why.map((item, index) => {
            const Icon = WHY_ICONS[index] || BadgeCheck;
            return (
              <li key={item.title} className={card}>
                {iconTile(<Icon className="h-6 w-6" />)}
                <h3 className="kq-display kq-h3 mt-5 text-[#0B1F3A]">{item.title}</h3>
                <p className="kq-prose mt-2 text-slate-600">{item.body}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── Tareeqa-e-kaar ───────────────────────────────────── */}
      <section id="how" className="border-y border-slate-200/70 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeading eyebrow={l.howEyebrow} title={t.home.howTitle} subtitle={l.howSubtitle} />
          <ol className="relative mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            <span className="absolute inset-x-[12.5%] top-7 hidden border-t-2 border-dashed border-teal-200 lg:block" aria-hidden />
            {t.home.steps.map((step, index) => {
              const Icon = STEP_ICONS[index] || Award;
              return (
                <li key={step.title} className="kq-reveal relative flex flex-col items-center text-center">
                  <span className="relative grid h-14 w-14 place-items-center rounded-2xl bg-[#0B1F3A] text-teal-300 shadow-lg shadow-slate-900/20 ring-8 ring-white">
                    <Icon className="h-6 w-6" />
                    <span
                      className="absolute -end-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-teal-500 text-xs font-bold text-white ring-2 ring-white"
                      dir="ltr"
                    >
                      {index + 1}
                    </span>
                  </span>
                  <p className="mt-5 text-sm font-bold text-teal-700">{l.stepLabel(index + 1)}</p>
                  <h3 className="kq-display kq-h3 mt-1 text-[#0B1F3A]">{step.title}</h3>
                  <p className="kq-prose mt-2 max-w-xs text-slate-600">{step.body}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ── Levels ───────────────────────────────────────────── */}
      {levels.length > 0 && (
        <section id="levels" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeading eyebrow={l.levelsEyebrow} title={l.levelsTitle} subtitle={l.levelsSubtitle} />
          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {levels.map((level) => (
              <li key={level.level} className={`${card} flex flex-col`}>
                <div className="flex items-end justify-between">
                  <span className="text-5xl font-bold leading-none tracking-tight text-[#0B1F3A]/10" dir="ltr">
                    {String(level.level).padStart(2, "0")}
                  </span>
                  <span className="flex items-end gap-1" aria-hidden dir="ltr">
                    {[1, 2, 3, 4, 5].map((bar) => (
                      <span
                        key={bar}
                        className={`w-1.5 rounded-full ${bar <= level.level ? "bg-teal-600" : "bg-slate-200"}`}
                        style={{ height: `${8 + bar * 5}px` }}
                      />
                    ))}
                  </span>
                </div>
                <h3 className="kq-display mt-4 text-lg text-[#0B1F3A]">{level.name}</h3>
                {level.studentNote && <p className="kq-prose mt-1.5 flex-1 text-slate-600">{level.studentNote}</p>}
                <p className="mt-4 border-t border-slate-100 pt-3 text-xs font-semibold text-teal-800">
                  {l.levelQuestions(level.shortCount, level.mcqCount)}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* ── Programs ─────────────────────────────────────────── */}
      {programs.length > 0 && (
        <section id="programs" className="border-y border-slate-200/70 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
            <SectionHeading eyebrow={l.programsEyebrow} title={l.programsTitle} subtitle={l.programsSubtitle} />
            <ul className={`mt-12 grid gap-5 ${programs.length > 1 ? "md:grid-cols-2" : "mx-auto max-w-2xl"}`}>
              {programs.map((program) => (
                <li key={program.id} className={card}>
                  <div className="flex items-center gap-3.5">
                    {iconTile(<GraduationCap className="h-6 w-6" />)}
                    <h3 className="kq-display kq-h3 text-[#0B1F3A]" dir={hasArabicScript(program.name) ? "rtl" : "ltr"}>
                      {program.name}
                    </h3>
                  </div>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {program.trades.map((trade) => (
                      <li
                        key={trade}
                        dir={hasArabicScript(trade) ? "rtl" : "ltr"}
                        className="rounded-full border border-teal-600/15 bg-teal-50 px-3.5 py-1.5 text-sm font-semibold text-teal-900"
                      >
                        {trade}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ── Certificate ──────────────────────────────────────── */}
      <section id="certificate" className="relative isolate overflow-hidden bg-[#0B1F3A] text-white">
        <div
          className="absolute inset-0 -z-10"
          style={{
            backgroundImage:
              "radial-gradient(50rem 34rem at 12% 0%, rgba(20,184,166,.22), transparent 60%), radial-gradient(40rem 30rem at 100% 100%, rgba(184,137,43,.16), transparent 60%)",
          }}
          aria-hidden
        />
        <div className="kq-pattern absolute inset-0 -z-10 opacity-[0.05]" aria-hidden />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-12 pt-20 sm:px-6 sm:pt-24 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow={l.certEyebrow} title={l.certTitle} subtitle={l.certSubtitle} center={false} light />
            <ul className="mt-8 space-y-4">
              {l.certPoints.map((point, index) => {
                const Icon = CERT_ICONS[index] || Check;
                return (
                  <li key={point} className="kq-reveal flex items-center gap-3.5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-teal-300 ring-1 ring-white/10">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="kq-prose text-slate-100">{point}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link href={portalPath(base, "/verify")} className={heroPrimaryLinkClass}>
                <ShieldCheck className="h-5 w-5" /> {t.home.verifyCta}
              </Link>
            </div>
            <p className="kq-prose mt-4 max-w-md text-slate-400">{t.home.verifyBody}</p>
          </div>
          <div className="kq-reveal relative">
            <div className="absolute -inset-6 rounded-[2.5rem] bg-teal-400/10 blur-3xl" aria-hidden />
            <div className="relative rounded-2xl bg-white/5 p-2 ring-1 ring-white/10 sm:p-3">{sample && <SampleCertificate view={sample} />}</div>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20">
          <div className="kq-reveal flex gap-4 rounded-2xl border border-amber-200/30 bg-amber-100/10 p-5 sm:p-6">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-200/15 text-amber-200">
              <Scale className="h-6 w-6" />
            </span>
            <div>
              <h3 className="kq-display text-lg text-amber-100">{l.disclaimerTitle}</h3>
              <p className="kq-prose mt-1 text-amber-50/90">{l.disclaimer}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Hidayat (admin) ──────────────────────────────────── */}
      <section id="guidelines" className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeading eyebrow={l.guidelinesEyebrow} title={t.home.guidelinesTitle} subtitle={t.home.guidelinesNote} />
        <div className="kq-reveal mt-10 flex gap-4 rounded-2xl border border-amber-300/70 bg-amber-50 p-4 sm:p-5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800">
            <IdCard className="h-6 w-6" />
          </span>
          <div>
            <h3 className="kq-display text-lg text-[#0B1F3A]">{l.idTitle}</h3>
            <p className="kq-prose mt-1 text-slate-700">{l.idBody}</p>
          </div>
        </div>
        {instructions.length > 0 ? (
          <ol className="mt-4 space-y-3">
            {instructions.map((item, index) => (
              <li key={item.id} className="kq-reveal flex gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#0B1F3A] text-sm font-bold text-teal-200" dir="ltr">
                  {index + 1}
                </span>
                {/* dir="auto" nahi: "Kabiliq ..." se shuru hone wali Urdu hidayat ulti simt le leti. */}
                <p dir={hasArabicScript(item.text) ? "rtl" : "ltr"} className="kq-prose whitespace-pre-line text-start text-slate-800">
                  {item.text}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-8 text-center text-slate-500">{t.home.guidelinesEmpty}</p>
        )}
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          {loggedIn ? (
            <Link href={portalPath(base, "/dashboard")} className={primaryLinkClass}>
              {t.home.goAccount} <Arrow className="h-5 w-5" />
            </Link>
          ) : (
            <>
              <Link href={portalPath(base, "/register")} className={primaryLinkClass}>
                {t.home.readAndContinue} <Arrow className="h-5 w-5" />
              </Link>
              <Link
                href={portalPath(base, "/login")}
                className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {t.home.haveAccount}
              </Link>
            </>
          )}
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <section id="faq" className="border-t border-slate-200/70 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeading eyebrow={l.faqEyebrow} title={l.faqTitle} />
          <div className="kq-faq mt-10 divide-y divide-slate-200 rounded-3xl border border-slate-200/80 bg-white shadow-sm">
            {l.faq.map((item, index) => (
              <details key={item.q} className="group px-5 sm:px-7" open={index === 0}>
                <summary className="flex items-center justify-between gap-4 py-5">
                  <h3 className="kq-display text-lg text-[#0B1F3A]">{item.q}</h3>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 transition group-open:rotate-180 group-open:bg-teal-600 group-open:text-white">
                    <ChevronDown className="h-4 w-4" />
                  </span>
                </summary>
                <p className="kq-prose pb-6 text-slate-600">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Aakhri dawat ─────────────────────────────────────── */}
      {!loggedIn && (
        <section className="bg-white pb-20 sm:pb-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="kq-reveal relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-teal-700 via-[#0E4A57] to-[#0B1F3A] px-6 py-14 text-center text-white shadow-2xl shadow-teal-900/20 sm:px-12 sm:py-16">
            <div className="kq-pattern absolute inset-0 -z-10 opacity-[0.08]" aria-hidden />
            <h2 className="kq-display kq-h2 mx-auto max-w-2xl text-white">{l.finalTitle}</h2>
            <p className="kq-lead mx-auto mt-3 max-w-xl text-teal-50/90">{l.finalBody}</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href={portalPath(base, "/register")}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-7 py-3 text-base font-semibold text-[#0B1F3A] shadow-lg transition hover:bg-teal-50"
              >
                {t.home.start} <Arrow className="h-5 w-5" />
              </Link>
              <Link
                href={portalPath(base, "/verify")}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/25 px-7 py-3 text-base font-semibold text-white transition hover:bg-white/10"
              >
                <ShieldCheck className="h-5 w-5" /> {t.home.verifyCta}
              </Link>
            </div>
          </div>
          </div>
        </section>
      )}
    </>
  );
}
