import Link from "next/link";
import type { ReactNode } from "react";
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  IdCard,
  MonitorSmartphone,
  Scale,
  ShieldCheck,
  Stethoscope,
  Wifi,
  Wrench,
} from "lucide-react";
import { WRAP, onDarkPrimaryLinkClass, onDarkSecondaryLinkClass } from "@/components/ai-test/portal/styles";
import type { ProgramView } from "@/lib/ai-test/catalog";
import { hasArabicScript, splitLevelName } from "@/lib/ai-test/content";

// Kabiliq ke aam (public) pages ke mushtarka hisse — server components
// (docs/ai-test-module/03_SEO_DESIGN.md §6). Sirf logical classes (start / end): RTL / LTR dono.

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  tone = "light",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "center" | "start";
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <div className={`kq-reveal ${align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}`}>
      {eyebrow && <p className={`kq-eyebrow ${dark ? "text-teal-200" : "text-teal-700"}`}>{eyebrow}</p>}
      <h2 className={`kq-display kq-h2 ${eyebrow ? "mt-3" : ""} ${dark ? "text-white" : "text-[#0B1F3A]"}`}>{title}</h2>
      {subtitle && <p className={`kq-lead mt-3 ${dark ? "text-slate-300" : "text-slate-600"}`}>{subtitle}</p>}
    </div>
  );
}

// Andar ke pages ka upar wala hissa: raasta (Home › page), unwan, mukhtasar wazahat.
export function PageHero({
  rtl,
  home,
  eyebrow,
  title,
  subtitle,
  current,
  center = false,
  children,
}: {
  rtl: boolean;
  home: { href: string; label: string };
  eyebrow?: string;
  title: string;
  subtitle?: string;
  current: string;
  center?: boolean;
  children?: ReactNode;
}) {
  const Chevron = rtl ? ChevronLeft : ChevronRight;
  return (
    <section className="relative isolate overflow-hidden border-b border-slate-200/70 bg-[#FAFCFD]">
      <div
        className="absolute inset-0 -z-10 rtl:-scale-x-100"
        style={{
          backgroundImage:
            "radial-gradient(44rem 26rem at 100% -22%, rgba(20,184,166,.18), transparent 62%), radial-gradient(34rem 22rem at -6% 122%, rgba(224,168,46,.13), transparent 60%)",
        }}
        aria-hidden
      />
      <div className="kq-pattern-ink absolute inset-0 -z-10 opacity-[0.035]" aria-hidden />
      <div className={`${WRAP} py-10 sm:py-14 ${center ? "text-center" : ""}`}>
        <nav aria-label="Breadcrumb" className={`kq-rise mb-6 flex items-center gap-1.5 text-sm text-slate-500 ${center ? "justify-center" : ""}`}>
          <Link href={home.href} className="transition hover:text-[#0B1F3A]">
            {home.label}
          </Link>
          <Chevron className="h-3.5 w-3.5 shrink-0" />
          <span className="font-semibold text-slate-700" aria-current="page">
            {current}
          </span>
        </nav>
        {eyebrow && <p className="kq-eyebrow kq-rise text-teal-700">{eyebrow}</p>}
        <h1 className={`kq-display kq-hpage kq-rise kq-delay-1 mt-3 max-w-3xl text-[#0B1F3A] ${center ? "mx-auto" : ""}`}>{title}</h1>
        {subtitle && <p className={`kq-lead kq-rise kq-delay-2 mt-4 max-w-2xl text-slate-600 ${center ? "mx-auto" : ""}`}>{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}

// Page ke aakhir ki dawat (gehra panel).
export function CtaBand({
  rtl,
  title,
  body,
  primary,
  secondary,
  background = "bg-white",
}: {
  rtl: boolean;
  title: string;
  body: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
  background?: string;
}) {
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  return (
    <section className={`${background} py-16 sm:py-20`}>
      <div className={WRAP}>
        <div className="kq-reveal relative isolate overflow-hidden rounded-[2rem] bg-[#0B1F3A] px-6 py-14 text-center text-white sm:px-12 sm:py-16">
          <div
            className="absolute inset-0 -z-10"
            style={{
              backgroundImage:
                "radial-gradient(40rem 26rem at 100% 0%, rgba(20,184,166,.4), transparent 60%), radial-gradient(34rem 24rem at 0% 100%, rgba(224,168,46,.2), transparent 60%)",
            }}
            aria-hidden
          />
          <div className="kq-pattern absolute inset-0 -z-10 opacity-[0.07]" aria-hidden />
          <h2 className="kq-display kq-h2 mx-auto max-w-2xl text-white">{title}</h2>
          <p className="kq-lead mx-auto mt-3 max-w-xl text-slate-200">{body}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href={primary.href} className={onDarkPrimaryLinkClass}>
              {primary.label} <Arrow className="h-5 w-5" />
            </Link>
            {secondary && (
              <Link href={secondary.href} className={onDarkSecondaryLinkClass}>
                <ShieldCheck className="h-5 w-5" /> {secondary.label}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function FaqList({ items, openFirst = true }: { items: Array<{ q: string; a: string }>; openFirst?: boolean }) {
  return (
    <div className="kq-faq kq-shadow divide-y divide-slate-200 rounded-3xl border border-slate-200/80 bg-white">
      {items.map((item, index) => (
        <details key={item.q} className="group px-5 sm:px-7" open={openFirst && index === 0}>
          <summary className="flex items-center justify-between gap-4 py-5">
            <h3 className="kq-display text-lg text-[#0B1F3A]">{item.q}</h3>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 transition group-open:rotate-180 group-open:bg-[#0B1F3A] group-open:text-white">
              <ChevronDown className="h-4 w-4" />
            </span>
          </summary>
          <p className="kq-prose pb-6 text-slate-600">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

// ── Levels ──────────────────────────────────────────────────────────────────
export type LevelView = { level: number; name: string; shortCount: number; mcqCount: number };

// Satrein: har level ki patti us ke sawalon ki tadaad ke mutabiq lambi (har zaban / chaurai par theek).
export function LevelRows({ levels, questions }: { levels: LevelView[]; questions: (short: number, mcq: number) => string }) {
  const max = Math.max(1, ...levels.map((item) => item.shortCount + item.mcqCount));
  return (
    <ol className="space-y-2.5">
      {levels.map((item) => {
        const { label } = splitLevelName(item.name);
        const width = Math.max(14, Math.round(((item.shortCount + item.mcqCount) / max) * 100));
        return (
          <li key={item.level} className="kq-reveal flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4">
            <span className="kq-num grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#0B1F3A] text-lg font-bold text-teal-200" dir="ltr">
              {item.level}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <span className="font-bold text-[#0B1F3A]" dir={hasArabicScript(label) ? "rtl" : "ltr"}>
                  {label}
                </span>
                <span className="text-xs font-semibold text-slate-500">{questions(item.shortCount, item.mcqCount)}</span>
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-gradient-to-r from-teal-500 to-[#0B1F3A] rtl:bg-gradient-to-l" style={{ width: `${width}%` }} />
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// Seerhi: bari screen par 5 satoon — level jitna ooncha, satoon utna buland (sawal zyada, mushkil zyada).
export function LevelStairs({ levels, legend }: { levels: LevelView[]; legend: string }) {
  const heights = [7, 9.25, 11.5, 13.75, 16];
  return (
    <div className="kq-reveal">
      <ol className="flex items-end gap-3 lg:gap-4">
        {levels.map((item) => {
          const { tag, label } = splitLevelName(item.name);
          return (
            <li key={item.level} className="flex min-w-0 flex-1 flex-col">
              {tag && <span className="mb-0.5 block text-center text-xs font-semibold text-slate-500">{tag}</span>}
              <span className="kq-display mb-3 block text-center text-xl text-[#0B1F3A]" dir={hasArabicScript(label) ? "rtl" : "ltr"}>
                {label}
              </span>
              <div
                className="relative overflow-hidden rounded-t-3xl bg-gradient-to-b from-[#0F766E] to-[#0B1F3A] shadow-lg shadow-slate-900/10"
                style={{ height: `${heights[Math.min(5, Math.max(1, item.level)) - 1]}rem` }}
              >
                <div className="kq-pattern absolute inset-0 opacity-[0.08]" aria-hidden />
                <span className="kq-num absolute inset-x-0 top-4 text-center text-5xl font-bold leading-none text-white" dir="ltr">
                  {item.level}
                </span>
                <span className="kq-num absolute inset-x-0 bottom-4 text-center text-base font-bold text-teal-100" dir="ltr">
                  {item.shortCount} + {item.mcqCount}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="h-1.5 rounded-b-full bg-[#0B1F3A]" aria-hidden />
      <p className="mt-4 text-center text-sm text-slate-500">{legend}</p>
    </div>
  );
}

// ── Programs ────────────────────────────────────────────────────────────────

export function ProgramCard({
  program,
  labels,
  maxTrades,
}: {
  program: ProgramView;
  labels: { technical: string; medical: string; more: (count: number) => string };
  maxTrades?: number;
}) {
  const medical = program.field === "medical";
  const Icon = medical ? Stethoscope : Wrench;
  const shown = maxTrades ? program.trades.slice(0, maxTrades) : program.trades;
  const hidden = program.trades.length - shown.length;
  return (
    <li className="kq-reveal kq-shadow rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="flex items-start gap-3.5">
        <span
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${
            medical ? "bg-rose-50 text-rose-700 ring-1 ring-rose-600/10" : "bg-teal-50 text-teal-700 ring-1 ring-teal-600/10"
          }`}
        >
          <Icon className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${medical ? "bg-rose-50 text-rose-800" : "bg-slate-100 text-slate-700"}`}>
            {medical ? labels.medical : labels.technical}
          </span>
          <h3 className="kq-display kq-h3 mt-1.5 text-[#0B1F3A]" dir={hasArabicScript(program.name) ? "rtl" : "ltr"}>
            {program.name}
          </h3>
        </div>
      </div>
      <ul className="mt-4 flex flex-wrap gap-2">
        {shown.map((trade) => (
          <li
            key={trade}
            dir={hasArabicScript(trade) ? "rtl" : "ltr"}
            className="rounded-full border border-slate-200 bg-[#F7F9FC] px-3.5 py-1.5 text-sm font-semibold text-slate-800"
          >
            {trade}
          </li>
        ))}
        {hidden > 0 && <li className="rounded-full bg-[#0B1F3A] px-3.5 py-1.5 text-sm font-semibold text-teal-100">{labels.more(hidden)}</li>}
      </ul>
    </li>
  );
}

// ── Chhote hisse ────────────────────────────────────────────────────────────
// Shanakhti card ki lazmi jaanch.
export function IdCallout({ title, body }: { title: string; body: string }) {
  return (
    <div className="kq-reveal flex gap-4 rounded-3xl border border-amber-300/70 bg-amber-50 p-5 sm:p-6">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-800">
        <IdCard className="h-6 w-6" />
      </span>
      <div>
        <h3 className="kq-display text-lg text-[#0B1F3A]">{title}</h3>
        <p className="kq-prose mt-1 text-slate-700">{body}</p>
      </div>
    </div>
  );
}

const NEED_ICONS = [IdCard, MonitorSmartphone, Wifi, Armchair];

// "Test ke din kya chahiye" — 4 cheezen. narrow: tang column mein do-do.
export function NeedList({ title, items, narrow = false }: { title: string; items: string[]; narrow?: boolean }) {
  return (
    <div className="kq-reveal kq-shadow rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-7">
      <h3 className="kq-display kq-h3 text-[#0B1F3A]">{title}</h3>
      <ul className={`mt-4 grid gap-3 sm:grid-cols-2 ${narrow ? "" : "lg:grid-cols-4"}`}>
        {items.map((item, index) => {
          const Icon = NEED_ICONS[index] || IdCard;
          return (
            <li key={item} className="flex items-center gap-3 rounded-2xl bg-[#F4F7FB] p-3.5 text-sm font-semibold leading-6 text-slate-800">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-teal-700 ring-1 ring-slate-200">
                <Icon className="h-5 w-5" />
              </span>
              {item}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Medical / sehat ke shobe ke certificate ki wazahat (license nahi).
export function MedicalNote({ title, body, tone = "light" }: { title: string; body: string; tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  return (
    <div className={`kq-reveal flex gap-4 rounded-3xl border p-5 sm:p-6 ${dark ? "border-amber-200/30 bg-amber-100/10" : "border-amber-300/70 bg-amber-50"}`}>
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${dark ? "bg-amber-200/15 text-amber-200" : "bg-amber-100 text-amber-800"}`}>
        <Scale className="h-6 w-6" />
      </span>
      <div>
        <h3 className={`kq-display text-lg ${dark ? "text-amber-100" : "text-[#0B1F3A]"}`}>{title}</h3>
        <p className={`kq-prose mt-1 ${dark ? "text-amber-50/90" : "text-slate-700"}`}>{body}</p>
      </div>
    </div>
  );
}

// Teer wala link ("tamam sawalat dekhein →").
export function MoreLink({ href, rtl, children, tone = "light" }: { href: string; rtl: boolean; children: ReactNode; tone?: "light" | "dark" }) {
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-2 text-sm font-bold underline-offset-4 hover:underline sm:text-base ${
        tone === "dark" ? "text-teal-200 hover:text-white" : "text-teal-700 hover:text-teal-900"
      }`}
    >
      {children}
      <Arrow className="h-4 w-4 transition group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
    </Link>
  );
}
