import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowLeft, ArrowRight, Stethoscope, Wrench } from "lucide-react";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import { CtaBand, MedicalNote, OutlineLevel, OutlinePromise, PageHero, levelTone } from "@/components/ai-test/portal/marketing";
import { WRAP, onDarkPrimaryLinkClass, onDarkSecondaryLinkClass } from "@/components/ai-test/portal/styles";
import { getActiveDiplomas } from "@/lib/ai-test/catalog";
import { pickName, readProgramField } from "@/lib/ai-test/content";
import { LOCALE_INFO, getDict, type Locale } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getAllLevels, levelText } from "@/lib/ai-test/levels";
import { outlinePath } from "@/lib/ai-test/locale-path";
import { outlineView, technologyOutlineKey } from "@/lib/ai-test/outlines";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { SITE_NAME, absoluteUrl, breadcrumbLd, getSeoContext, jsonLd, portalMetadata } from "@/lib/ai-test/seo";
import { getCurrentStudent } from "@/lib/ai-test/session";

export const dynamic = "force-dynamic";

// Ek shobe ka course outline: 5 level, har level ke naye topics (level 2 se "pichle levels ke topics bhi shamil").
// Test hamesha isi outline se banta hai (lib/ai-test/questions.ts). Outline `outlines.json` se; shoba (technology)
// database se — jo shoba chalu na ho us ka outline page nahi (404).

type Params = { params: Promise<{ key: string }> };

const KEY = /^[a-z0-9-]{1,120}$/;

// Metadata aur page dono ko ek hi request mein ek dafa database.
const loadDiplomas = cache(getActiveDiplomas);

type OutlineTrade = { id: string; name: string; program: string; medical: boolean };

async function tradesFor(key: string, locale: Locale): Promise<OutlineTrade[]> {
  const diplomas = await loadDiplomas();
  const trades: OutlineTrade[] = [];
  for (const diploma of diplomas) {
    for (const tech of diploma.technologies) {
      if (technologyOutlineKey(tech) !== key) continue;
      trades.push({
        id: tech.id,
        name: pickName(tech.name, tech.i18n, locale),
        program: pickName(diploma.name, diploma.i18n, locale),
        medical: readProgramField(diploma.i18n) === "medical",
      });
    }
  }
  return trades;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const [{ key }, locale] = await Promise.all([params, getLocale()]);
  const t = getDict(locale);
  const view = KEY.test(key) ? outlineView(key, locale) : null;
  let trades: OutlineTrade[] = [];
  try {
    trades = view ? await tradesFor(key, locale) : [];
  } catch {
    trades = [];
  }
  if (!view || trades.length === 0) return { title: t.outline.eyebrow, robots: { index: false, follow: false } };
  const name = trades[0].name;
  return portalMetadata({ locale, path: outlinePath(key), title: t.seo.outlineTitle(name), description: t.seo.outlineDescription(name), index: true });
}

export default async function KabiliqOutlinePage({ params }: Params) {
  const [{ key }, base, locale] = await Promise.all([params, getPortalBase(), getLocale()]);
  const t = getDict(locale);
  const o = t.outline;
  const rtl = LOCALE_INFO[locale].dir === "rtl";
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  const to = (path: string) => portalPath(base, path);

  const view = KEY.test(key) ? outlineView(key, locale) : null;
  if (!view) notFound();

  let trades: OutlineTrade[] = [];
  let levelConfigs: Awaited<ReturnType<typeof getAllLevels>> = [];
  let loggedIn = false;
  try {
    const [found, allLevels, student] = await Promise.all([tradesFor(key, locale), getAllLevels(), getCurrentStudent()]);
    trades = found;
    levelConfigs = allLevels;
    loggedIn = Boolean(student);
  } catch {
    return <SetupMissing />;
  }
  if (trades.length === 0) notFound();

  const first = trades[0];
  const name = first.name;
  const medical = trades.some((item) => item.medical);
  const programs = [...new Set(trades.map((item) => item.program))];
  const registerHref = `${to("/guidelines")}?trade=${encodeURIComponent(first.id)}`;
  const primary = loggedIn ? { href: to("/dashboard"), label: o.goAccount } : { href: registerHref, label: o.register };

  const levels = view.levels.map((item) => {
    const config = levelConfigs.find((row) => row.level === item.level);
    return {
      ...item,
      name: config ? levelText(config, locale).name : t.dashboard.levelN(item.level),
      active: config ? config.isActive : true,
    };
  });

  const seo = await getSeoContext();
  const crumbs = breadcrumbLd(seo, locale, [
    { name: t.nav.home, path: "/" },
    { name: o.indexCrumb, path: "/outline" },
    { name, path: outlinePath(key) },
  ]);
  // Google ke liye: "LearningResource" (course outline) — har level ek hissa, us ke topics "teaches".
  const resource = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: `${name} — ${o.eyebrow}`,
    description: t.seo.outlineDescription(name),
    url: absoluteUrl(seo, locale, outlinePath(key)),
    inLanguage: locale,
    learningResourceType: "Course outline",
    educationalLevel: levels.map((item) => item.name).join(" · "),
    provider: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl(seo, locale, "/") },
    hasPart: levels.map((item) => ({
      "@type": "LearningResource",
      name: item.name,
      teaches: item.topics,
    })),
  };

  const FieldIcon = medical ? Stethoscope : Wrench;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(crumbs) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(resource) }} />
      <PageHero
        rtl={rtl}
        home={{ href: to("/"), label: t.nav.home }}
        eyebrow={o.eyebrow}
        title={name}
        subtitle={o.subtitle(programs[0], view.topicCount)}
        current={o.eyebrow}
      >
        {/* Chhoti screen (1280 × ~520) par bhi pehli nazar mein level 1 shuru ho — shoba aur buttons ek hi satar mein. */}
        <div className="kq-rise kq-delay-3 mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <Link href={primary.href} className={onDarkPrimaryLinkClass} rel={loggedIn ? undefined : "nofollow"}>
            {primary.label} <Arrow className="h-5 w-5" />
          </Link>
          <Link href={to("/outline")} className={onDarkSecondaryLinkClass}>
            {o.allOutlines}
          </Link>
          <span
            className={`inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-sm font-bold ring-1 sm:self-center ${
              medical ? "bg-rose-500/10 text-rose-200 ring-rose-300/30" : "bg-teal-500/10 text-teal-200 ring-teal-300/30"
            }`}
          >
            <FieldIcon className="h-4 w-4" />
            {medical ? t.landing.fieldMedical : t.landing.fieldTechnical}
          </span>
        </div>
        {programs.length > 1 && (
          <p className="kq-rise kq-delay-3 mt-3 text-sm text-slate-300">
            <span className="text-slate-400">{o.offeredIn}:</span> {programs.join(" · ")}
          </p>
        )}
      </PageHero>

      <section className="kq-paper">
        <div className={`${WRAP} space-y-4 py-8 sm:py-10`}>
          <OutlinePromise title={o.alwaysTitle} body={o.alwaysBody} points={o.points} note={o.topicsOnly} rtl={rtl} />
          <nav aria-label={o.levelsNav} className="flex flex-wrap items-center gap-2 pt-2">
            <span className="kq-label me-1 text-slate-500">{o.levelsNav}</span>
            {levels.map((item) => (
              <a
                key={item.level}
                href={`#level-${item.level}`}
                className={`kq-num grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-b text-base text-white transition hover:-translate-y-0.5 ${levelTone(item.level)}`}
                dir="ltr"
              >
                {item.level}
              </a>
            ))}
          </nav>

          <div className="min-w-0 space-y-4">
            {levels.map((item) => (
              <OutlineLevel
                key={item.level}
                level={item.level}
                name={item.name}
                includes={o.includes(item.level)}
                newTopics={o.newTopics(item.topics.length)}
                topics={item.topics}
                notOffered={item.active ? undefined : o.notOffered}
              />
            ))}
            {medical && <MedicalNote title={t.landing.disclaimerTitle} body={t.landing.disclaimer} />}
          </div>
        </div>
      </section>

      <CtaBand
        rtl={rtl}
        background="kq-paper-2"
        title={o.finalTitle(name)}
        body={o.finalBody}
        primary={primary}
        secondary={{ href: to("/verify"), label: t.home.verifyCta }}
      />
    </>
  );
}
