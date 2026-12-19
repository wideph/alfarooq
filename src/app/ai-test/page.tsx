import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Award, BadgeCheck, Globe2, Layers, MonitorPlay, Receipt, ShieldCheck, UserPlus, Video } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { heroPrimaryLinkClass, primaryLinkClass } from "@/components/ai-test/portal/styles";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import Logo from "@/components/ai-test/portal/Logo";
import { pickText } from "@/lib/ai-test/content";
import { LOCALE_INFO, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { getCurrentStudent } from "@/lib/ai-test/session";
import { getResolvedAiTestSettings, localizedSettingsTexts } from "@/lib/ai-test/settings";

export const dynamic = "force-dynamic";

// Home (test domain par index ho sakta hai — middleware sirf yahan noindex nahi lagata).
export const metadata: Metadata = { robots: { index: true, follow: true } };

const FEATURE_ICONS = [Layers, Globe2, Video, BadgeCheck];
const STEP_ICONS = [UserPlus, Receipt, MonitorPlay, Award];

export default async function KabiliqHomePage() {
  const [base, locale] = await Promise.all([getPortalBase(), getLocale()]);
  const t = getDict(locale);
  const Arrow = LOCALE_INFO[locale].dir === "rtl" ? ArrowLeft : ArrowRight;

  let instructions: Array<{ id: string; text: string }> = [];
  let headline = t.home.headline;
  let loggedIn = false;
  try {
    const [rows, settings, student] = await Promise.all([
      prisma.aiTestInstruction.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true, text: true, i18n: true },
      }),
      getResolvedAiTestSettings(),
      getCurrentStudent(),
    ]);
    instructions = rows.map((row) => ({ id: row.id, text: pickText(row.text, row.i18n, locale, "text") }));
    headline = localizedSettingsTexts(settings, locale).portalTitle;
    loggedIn = Boolean(student);
  } catch {
    return <SetupMissing />;
  }

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-[#0B1F3A] text-white">
        <div className="kq-grid absolute inset-0" aria-hidden />
        <div
          className="absolute -top-40 end-[-10rem] h-[30rem] w-[30rem] rounded-full bg-teal-500/25 blur-3xl"
          aria-hidden
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:py-20 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-teal-100">
              <ShieldCheck className="h-3.5 w-3.5" />
              {t.home.eyebrow}
            </span>
            <h1 className="kq-display mt-5 text-3xl text-white sm:text-5xl">{headline}</h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">{t.home.subtitle}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {loggedIn ? (
                <Link href={portalPath(base, "/dashboard")} className={heroPrimaryLinkClass}>
                  {t.home.goAccount} <Arrow className="h-5 w-5" />
                </Link>
              ) : (
                <>
                  <Link href="#guidelines" className={heroPrimaryLinkClass}>
                    {t.home.start} <Arrow className="h-5 w-5" />
                  </Link>
                  <Link
                    href={portalPath(base, "/login")}
                    className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-white/20 px-6 py-3 text-base font-semibold text-white transition hover:bg-white/10"
                  >
                    {t.home.haveAccount}
                  </Link>
                </>
              )}
            </div>
            <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {t.home.features.map((feature, index) => {
                const Icon = FEATURE_ICONS[index] || BadgeCheck;
                return (
                  <li key={feature.title} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <Icon className="h-5 w-5 text-teal-300" />
                    <p className="mt-2 text-sm font-bold text-white">{feature.title}</p>
                    <p className="text-xs leading-5 text-slate-400">{feature.body}</p>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Certificate ki jhalak (sirf design) */}
          <div className="relative mx-auto hidden w-full max-w-md lg:block" aria-hidden>
            <div className="absolute inset-0 translate-x-4 translate-y-4 rotate-2 rounded-2xl bg-teal-400/20" />
            <div className="relative rounded-2xl bg-[#FFFDF7] p-3 shadow-2xl">
              <div className="rounded-xl border-2 border-[#B8892B] p-1">
                <div className="flex flex-col items-center rounded-lg border border-[#B8892B]/60 px-6 py-7 text-center">
                  <Logo className="h-10 w-10" />
                  <p className="mt-2 font-[family-name:var(--font-cert-display)] text-sm font-bold tracking-[0.35em] text-[#0B1F3A]" dir="ltr">
                    KABILIQ
                  </p>
                  <p className="kq-display mt-3 text-xl text-[#0B1F3A]">{t.home.certPreviewTitle}</p>
                  <div className="mt-4 h-2 w-40 rounded bg-slate-200" />
                  <div className="mt-2 h-3 w-52 rounded bg-[#0B1F3A]/80" />
                  <div className="mt-3 h-2 w-44 rounded bg-slate-200" />
                  <div className="mt-2 h-2.5 w-32 rounded bg-teal-700/70" />
                  <div className="mt-6 flex w-full items-end justify-between">
                    <div className="space-y-1.5">
                      <div className="h-1.5 w-16 rounded bg-slate-300" />
                      <div className="h-1.5 w-20 rounded bg-slate-300" />
                    </div>
                    <div className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-[#E9C46A] to-[#B8892B] shadow">
                      <BadgeCheck className="h-7 w-7 text-white" />
                    </div>
                    <div className="grid h-12 w-12 grid-cols-4 gap-0.5 rounded bg-white p-1 ring-1 ring-slate-200">
                      {Array.from({ length: 16 }).map((_, index) => (
                        <span key={index} className={(index * 7) % 3 === 0 ? "bg-slate-900" : "bg-slate-200"} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works ────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
        <h2 className="kq-display text-center text-2xl text-slate-900 sm:text-3xl">{t.home.howTitle}</h2>
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {t.home.steps.map((step, index) => {
            const Icon = STEP_ICONS[index] || Award;
            return (
              <li key={step.title} className="relative rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <span className="absolute end-5 top-5 text-4xl font-black text-slate-100" aria-hidden>
                  {index + 1}
                </span>
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-teal-50 text-teal-700">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-7 text-slate-600">{step.body}</p>
              </li>
            );
          })}
        </ol>
      </section>

      {/* ── Guidelines (admin hidayat) ──────────────────────── */}
      <section id="guidelines" className="scroll-mt-20 border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-14 sm:py-20">
          <h2 className="kq-display text-2xl text-slate-900 sm:text-3xl">{t.home.guidelinesTitle}</h2>
          <p className="mt-2 text-sm text-slate-600">{t.home.guidelinesNote}</p>
          {instructions.length > 0 ? (
            <ol className="mt-8 space-y-3">
              {instructions.map((item, index) => (
                <li key={item.id} className="flex gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0B1F3A] text-sm font-bold text-white">
                    {index + 1}
                  </span>
                  <p dir="auto" className="kq-prose whitespace-pre-line text-start text-base text-slate-800">
                    {item.text}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-6 text-slate-500">{t.home.guidelinesEmpty}</p>
          )}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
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
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t.home.haveAccount}
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ── Verify banner ───────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
        <div className="flex flex-col items-start gap-6 rounded-3xl bg-gradient-to-br from-teal-700 to-[#0B1F3A] p-8 text-white sm:flex-row sm:items-center sm:p-10">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/10">
            <ShieldCheck className="h-7 w-7 text-teal-200" />
          </span>
          <div className="flex-1">
            <h2 className="kq-display text-xl text-white sm:text-2xl">{t.home.verifyTitle}</h2>
            <p className="mt-1.5 text-sm leading-7 text-teal-50/90">{t.home.verifyBody}</p>
          </div>
          <Link
            href={portalPath(base, "/verify")}
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3 text-base font-semibold text-[#0B1F3A] hover:bg-teal-50"
          >
            {t.home.verifyCta}
          </Link>
        </div>
      </section>
    </>
  );
}
