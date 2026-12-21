import Link from "next/link";
import type { ReactNode } from "react";
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Brain,
  ChevronLeft,
  ChevronRight,
  IdCard,
  Layers,
  MonitorSmartphone,
  Plus,
  Scale,
  ShieldCheck,
  Shuffle,
  Wifi,
} from "lucide-react";
import { Rosette, Seal } from "@/components/ai-test/portal/guilloche";
import { programIcon } from "@/components/ai-test/portal/program-icons";
import { WRAP, onDarkPrimaryLinkClass, onDarkSecondaryLinkClass } from "@/components/ai-test/portal/styles";
import type { ProgramView } from "@/lib/ai-test/catalog";
import { hasArabicScript, splitLevelName } from "@/lib/ai-test/content";

// Kabiliq ke aam (public) pages ke mushtarka hisse — server components
// (docs/ai-test-module/03_SEO_DESIGN.md §7). Sirf logical classes (start / end): RTL / LTR dono.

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
      {eyebrow && <p className={`kq-eyebrow ${dark ? "text-[#E3B755]" : "text-teal-700"}`}>{eyebrow}</p>}
      <h2 className={`kq-display kq-h2 ${eyebrow ? "mt-3" : ""} ${dark ? "text-white" : "text-[#0B1F3A]"}`}>{title}</h2>
      {subtitle && <p className={`kq-lead mt-3 ${dark ? "text-slate-300" : "text-slate-600"}`}>{subtitle}</p>}
    </div>
  );
}

// Andar ke pages ka upar wala hissa (gehra, guilloche ke saath): raasta (Home › page), unwan, mukhtasar wazahat.
// `aside`: bari screen par doosra column (misal certificate ka namoona).
export function PageHero({
  rtl,
  home,
  eyebrow,
  title,
  subtitle,
  current,
  center = false,
  children,
  aside,
}: {
  rtl: boolean;
  home: { href: string; label: string };
  eyebrow?: string;
  title: string;
  subtitle?: string;
  current: string;
  center?: boolean;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  const Chevron = rtl ? ChevronLeft : ChevronRight;
  const text = (
    <div className={`min-w-0 ${center ? "text-center" : ""}`}>
      <nav aria-label="Breadcrumb" className={`kq-rise mb-4 flex items-center gap-1.5 text-sm text-slate-400 ${center ? "justify-center" : ""}`}>
        <Link href={home.href} className="transition hover:text-white">
          {home.label}
        </Link>
        <Chevron className="h-3.5 w-3.5 shrink-0" />
        <span className="font-semibold text-slate-200" aria-current="page">
          {current}
        </span>
      </nav>
      {eyebrow && <p className="kq-eyebrow kq-rise text-[#E3B755]">{eyebrow}</p>}
      <h1 className={`kq-display kq-hpage kq-rise kq-delay-1 mt-3 max-w-3xl text-white ${center ? "mx-auto" : ""}`}>{title}</h1>
      {subtitle && <p className={`kq-lead kq-rise kq-delay-2 mt-3 max-w-2xl text-slate-300 ${center ? "mx-auto" : ""}`}>{subtitle}</p>}
      {children}
    </div>
  );
  return (
    <section className="kq-ink z-10">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
        <Rosette small className={`kq-spin-slow absolute top-1/2 -mt-[15rem] w-[30rem] text-[#E3B755] opacity-[0.17] ${aside ? "-start-28" : "-end-24"}`} />
      </div>
      {aside ? (
        <div className={`${WRAP} grid items-start gap-x-12 gap-y-8 pb-9 pt-7 sm:pb-10 sm:pt-8 lg:grid-cols-[.96fr_1.04fr]`}>
          {text}
          <div className="kq-rise kq-delay-2 min-w-0">{aside}</div>
        </div>
      ) : (
        <div className={`${WRAP} pb-9 pt-7 sm:pb-11 sm:pt-8`}>{text}</div>
      )}
      <div className="kq-braid opacity-25" aria-hidden />
    </section>
  );
}

// Page ke aakhir ki dawat: gehri "sanad" — sunehri kinara, mohr, peeche guilloche.
export function CtaBand({
  rtl,
  title,
  body,
  primary,
  secondary,
  background = "kq-paper",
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
    <section className={`${background} py-12 sm:py-16`}>
      <div className={WRAP}>
        <div className="kq-ink kq-reveal overflow-hidden rounded-[1.75rem] px-6 py-11 text-center ring-1 ring-[#E3B755]/35 sm:px-12 sm:py-12">
          <div className="pointer-events-none absolute inset-0 -z-10 grid place-items-center overflow-hidden" aria-hidden>
            <Rosette className="kq-spin-slow w-[46rem] max-w-none shrink-0 text-[#E3B755] opacity-[0.16]" />
          </div>
          <div className="pointer-events-none absolute inset-2.5 rounded-[1.3rem] border border-[#E3B755]/25" aria-hidden />
          <Seal className="mx-auto w-[4.5rem] drop-shadow-[0_10px_18px_rgba(0,0,0,.5)]" />
          <h2 className="kq-display kq-h2 mx-auto mt-4 max-w-2xl text-white">{title}</h2>
          <p className="kq-lead mx-auto mt-2 max-w-xl text-slate-300">{body}</p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href={primary.href} className={onDarkPrimaryLinkClass}>
              {primary.label} <Arrow className="h-5 w-5" />
            </Link>
            {secondary && (
              <Link href={secondary.href} className={onDarkSecondaryLinkClass}>
                <ShieldCheck className="h-5 w-5 text-[#E3B755]" /> {secondary.label}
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
    <div className="kq-faq kq-shadow divide-y divide-[#EBE5D6] rounded-2xl border border-[#E4DDCC] bg-white">
      {items.map((item, index) => (
        <details key={item.q} className="group px-5 sm:px-7" open={openFirst && index === 0}>
          <summary className="flex items-center justify-between gap-4 py-4">
            <h3 className="kq-display kq-h3 text-[#0B1F3A]">{item.q}</h3>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#D8D0BC] text-[#0B1F3A] transition duration-300 group-open:rotate-45 group-open:border-[#0B1F3A] group-open:bg-[#0B1F3A] group-open:text-[#E3B755]">
              <Plus className="h-4 w-4" />
            </span>
          </summary>
          <p className="kq-prose pb-5 text-slate-600">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

// ── Levels ──────────────────────────────────────────────────────────────────
export type LevelView = { level: number; name: string; shortCount: number; mcqCount: number };

const NOTE_TONES = [
  "from-[#11877B] to-[#0B5A60]",
  "from-[#0D6E80] to-[#0A4763]",
  "from-[#0E5384] to-[#0A3460]",
  "from-[#17346A] to-[#0B1F3A]",
  "from-[#141C2E] to-[#04080F]",
];

// Level ka rang (note, outline ke level card).
export function levelTone(level: number): string {
  return NOTE_TONES[Math.min(NOTE_TONES.length, Math.max(1, Math.round(level))) - 1];
}

// Paanch "note": currency ke note ki tarah har level ka apna rang aur bara hindsa; jitna ooncha level utna
// buland note (seerhi) — aakhri (maahir) siyah aur sunehri.
export function LevelNotes({ levels, questions }: { levels: LevelView[]; questions: (short: number, mcq: number) => string }) {
  return (
    <ol className="kq-reveal flex items-end gap-2.5 lg:gap-3.5">
      {levels.map((item, index) => {
        const { tag, label } = splitLevelName(item.name);
        const tone = NOTE_TONES[Math.min(NOTE_TONES.length, Math.max(1, item.level)) - 1];
        const top = index === levels.length - 1 && levels.length > 1;
        return (
          <li
            key={item.level}
            className={`group relative isolate flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-gradient-to-b p-4 text-white shadow-xl shadow-slate-900/20 transition duration-300 hover:-translate-y-1.5 lg:p-5 ${tone} ${
              top ? "ring-1 ring-[#E3B755]/60" : ""
            }`}
            style={{ minHeight: `${11.5 + index * 1.45}rem` }}
          >
            <Rosette small className={`pointer-events-none absolute -end-14 -top-14 -z-10 w-48 opacity-[0.2] ${top ? "text-[#E3B755]" : "text-white"}`} />
            <span className="pointer-events-none absolute inset-1.5 -z-10 rounded-[0.8rem] border border-white/15" aria-hidden />
            <span className="kq-label text-white/70">{tag || `0${item.level}`}</span>
            <span className={`kq-num mt-1 text-[4.2rem] leading-[0.95] lg:text-[5rem] ${top ? "kq-gold-text" : "text-white"}`} dir="ltr">
              {item.level}
            </span>
            <span className="kq-display mt-auto block pt-3 text-xl lg:text-2xl" dir={hasArabicScript(label) ? "rtl" : "ltr"}>
              {label}
            </span>
            <span className="mt-2 block border-t border-white/15 pt-2 text-xs leading-5 text-white/80">{questions(item.shortCount, item.mcqCount)}</span>
          </li>
        );
      })}
    </ol>
  );
}

// Mobile: satrein (har level ki patti us ke sawalon ki tadaad ke mutabiq lambi).
export function LevelRows({ levels, questions }: { levels: LevelView[]; questions: (short: number, mcq: number) => string }) {
  const max = Math.max(1, ...levels.map((item) => item.shortCount + item.mcqCount));
  return (
    <ol className="space-y-2.5">
      {levels.map((item) => {
        const { label } = splitLevelName(item.name);
        const width = Math.max(14, Math.round(((item.shortCount + item.mcqCount) / max) * 100));
        const tone = NOTE_TONES[Math.min(NOTE_TONES.length, Math.max(1, item.level)) - 1];
        return (
          <li key={item.level} className="kq-reveal flex items-center gap-3.5 rounded-2xl border border-[#E4DDCC] bg-white p-3">
            <span className={`kq-num grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-b text-2xl text-white ${tone}`} dir="ltr">
              {item.level}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <span className="font-bold text-[#0B1F3A]" dir={hasArabicScript(label) ? "rtl" : "ltr"}>
                  {label}
                </span>
                <span className="text-xs font-semibold text-slate-500">{questions(item.shortCount, item.mcqCount)}</span>
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EFE9DB]">
                <div className="h-full rounded-full bg-gradient-to-r from-[#E3B755] to-[#0F766E] rtl:bg-gradient-to-l" style={{ width: `${width}%` }} />
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// ── Programs ────────────────────────────────────────────────────────────────

// Home: programs ki fehrist (register / khaata jaisi satrein) — har satar /programs ke usi program par le jati hai.
export function ProgramLedger({
  programs,
  href,
  rtl,
  count,
}: {
  programs: ProgramView[];
  href: string;
  rtl: boolean;
  count: (count: number) => string;
}) {
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  return (
    <ol className="kq-reveal grid gap-x-8 sm:grid-cols-2">
      {programs.map((program, index) => {
        const Icon = programIcon(program);
        const medical = program.field === "medical";
        return (
          <li key={program.id} className="border-b border-[#E4DDCC]">
            <Link href={`${href}#p-${program.id}`} className="group flex items-center gap-3 py-2.5">
              <span className="kq-mono w-5 shrink-0 text-[0.7rem] text-slate-400" dir="ltr">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full transition duration-300 ${
                  medical ? "bg-rose-50 text-rose-700 ring-1 ring-rose-600/15" : "bg-[#0B1F3A] text-[#E3B755] group-hover:bg-[#E3B755] group-hover:text-[#0B1F3A]"
                }`}
              >
                <Icon className="h-[1.15rem] w-[1.15rem]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.95rem] font-bold leading-6 text-[#0B1F3A] transition group-hover:text-teal-800" dir={hasArabicScript(program.name) ? "rtl" : "ltr"}>
                  {program.name}
                </span>
                <span className="block text-xs leading-5 text-slate-500">{count(program.trades.length)}</span>
              </span>
              <Arrow className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-700 rtl:group-hover:-translate-x-0.5" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

// Home ki chalti patti: shobon ke naam (ek dafa parhne ke liye, doosri nakal sirf harkat ke liye).
export function Ticker({ items }: { items: string[] }) {
  if (items.length < 6) return null;
  const fade = "linear-gradient(90deg, transparent, #000 9%, #000 91%, transparent)";
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {items.map((item) => (
        <li key={item} className="flex items-center gap-7 whitespace-nowrap pe-7 text-sm font-semibold text-slate-300">
          <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-[#E3B755]" aria-hidden />
          <span dir={hasArabicScript(item) ? "rtl" : "ltr"}>{item}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="kq-ticker-wrap overflow-hidden border-y border-white/10 bg-[#040B16] py-2.5" style={{ maskImage: fade, WebkitMaskImage: fade }}>
      <div className="kq-ticker">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

// ── Chhote hisse ────────────────────────────────────────────────────────────
// Shanakhti card ki lazmi jaanch.
export function IdCallout({ title, body }: { title: string; body: string }) {
  return (
    <div className="kq-reveal flex gap-4 rounded-2xl border border-[#E3B755]/60 bg-[#FBF3D9] p-5 sm:p-6">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#0B1F3A] text-[#E3B755]">
        <IdCard className="h-6 w-6" />
      </span>
      <div>
        <h3 className="kq-display kq-h3 text-[#0B1F3A]">{title}</h3>
        <p className="kq-prose mt-1 text-slate-700">{body}</p>
      </div>
    </div>
  );
}

const NEED_ICONS = [IdCard, MonitorSmartphone, Wifi, Armchair];

// "Test ke din kya chahiye" — 4 cheezen. narrow: tang column mein do-do.
export function NeedList({ title, items, narrow = false }: { title: string; items: string[]; narrow?: boolean }) {
  return (
    <div className="kq-reveal rounded-2xl border border-[#E4DDCC] bg-[#F4EFE3] p-4 sm:p-5">
      <h3 className="kq-label text-[#0B1F3A]">{title}</h3>
      <ul className={`mt-3 grid gap-2.5 sm:grid-cols-2 ${narrow ? "" : "lg:grid-cols-4"}`}>
        {items.map((item, index) => {
          const Icon = NEED_ICONS[index] || IdCard;
          return (
            <li key={item} className="flex items-center gap-3 rounded-xl bg-white p-3 text-sm font-semibold leading-6 text-slate-800 ring-1 ring-[#E4DDCC]">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0B1F3A] text-[#E3B755]">
                <Icon className="h-[1.1rem] w-[1.1rem]" />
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
    <div className={`kq-reveal flex gap-4 rounded-2xl border p-5 sm:p-6 ${dark ? "border-[#E3B755]/30 bg-[#E3B755]/10" : "border-[#E3B755]/60 bg-[#FBF3D9]"}`}>
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${dark ? "bg-[#E3B755]/15 text-[#F3DC96]" : "bg-[#0B1F3A] text-[#E3B755]"}`}>
        <Scale className="h-6 w-6" />
      </span>
      <div>
        <h3 className={`kq-display kq-h3 ${dark ? "text-[#F3DC96]" : "text-[#0B1F3A]"}`}>{title}</h3>
        <p className={`kq-prose mt-1 ${dark ? "text-slate-200" : "text-slate-700"}`}>{body}</p>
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
        tone === "dark" ? "text-[#F3DC96] hover:text-white" : "text-teal-700 hover:text-teal-900"
      }`}
    >
      {children}
      <Arrow className="h-4 w-4 transition group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
    </Link>
  );
}

// ── Course outline ──────────────────────────────────────────────────────────

// "Test hamesha isi outline se": wada + teen nuqte (random sawal / samajh, ratta nahi / har level pichle levels samait).
// outline page, outline index aur hidayat — sab par ek hi baat.
export function OutlinePromise({
  title,
  body,
  points,
  note,
  link,
  rtl,
}: {
  title: string;
  body: string;
  points: string[];
  note?: string;
  link?: { href: string; label: string };
  rtl: boolean;
}) {
  const icons = [Shuffle, Brain, Layers];
  return (
    <div className="kq-ink kq-reveal overflow-hidden rounded-2xl p-5 ring-1 ring-[#E3B755]/35 sm:p-6">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
        <Rosette small className="absolute -end-16 -top-16 w-52 text-[#E3B755] opacity-[0.16]" />
      </div>
      <p className="flex items-center gap-2.5 text-[#E3B755]">
        <BookOpenCheck className="h-5 w-5 shrink-0" />
        <span className="kq-display text-lg leading-7 text-white sm:text-xl">{title}</span>
      </p>
      <p className="mt-2 text-sm leading-7 text-slate-300">{body}</p>
      <ul className="mt-4 grid gap-2.5 sm:grid-cols-3">
        {points.map((point, index) => {
          const Icon = icons[index % icons.length];
          return (
            <li key={point} className="flex gap-2.5 rounded-xl bg-white/[0.06] p-3 text-sm leading-6 text-slate-200 ring-1 ring-white/10">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#E3B755]" />
              <span>{point}</span>
            </li>
          );
        })}
      </ul>
      {note && <p className="mt-3 text-xs leading-6 text-slate-400">{note}</p>}
      {link && (
        <div className="mt-4">
          <MoreLink href={link.href} rtl={rtl} tone="dark">
            {link.label}
          </MoreLink>
        </div>
      )}
    </div>
  );
}

// Outline ka ek level: rangeen hindsa, level ka naam, "Level 1…N-1 ke topics bhi shamil" (level 2 se), topics ki fehrist.
export function OutlineLevel({
  level,
  name,
  includes,
  newTopics,
  topics,
  notOffered,
}: {
  level: number;
  name: string;
  includes: string;
  newTopics: string;
  topics: string[];
  notOffered?: string;
}) {
  const { tag, label } = splitLevelName(name);
  return (
    <section id={`level-${level}`} aria-labelledby={`level-${level}-title`} className="kq-reveal kq-shadow scroll-mt-24 overflow-hidden rounded-2xl border border-[#E4DDCC] bg-white">
      <header className="flex items-center gap-3.5 border-b border-[#EEE8DA] p-4 sm:gap-4 sm:p-5">
        <span className={`kq-num grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-b text-2xl text-white sm:h-14 sm:w-14 sm:text-3xl ${levelTone(level)}`} dir="ltr">
          {level}
        </span>
        <div className="min-w-0 flex-1">
          {tag && <p className="kq-label text-slate-500">{tag}</p>}
          <h2 id={`level-${level}-title`} className="kq-display kq-h3 text-[#0B1F3A]" dir={hasArabicScript(label) ? "rtl" : "ltr"}>
            {label}
          </h2>
        </div>
        <span className="flex shrink-0 flex-col items-end gap-1 text-end">
          <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800 ring-1 ring-teal-700/15">{newTopics}</span>
          {notOffered && <span className="text-xs font-semibold text-slate-400">{notOffered}</span>}
        </span>
      </header>
      {includes && (
        <p className="flex items-center gap-2.5 border-b border-[#F1E3B5] bg-[#FBF3D9] px-4 py-2.5 text-sm font-bold text-[#6B4E0E] sm:px-5">
          <Layers className="h-4 w-4 shrink-0 text-[#B8892A]" />
          {includes}
        </p>
      )}
      <ol className="grid gap-x-8 gap-y-2.5 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
        {topics.map((topic, index) => (
          <li key={`${index}-${topic}`} className="flex gap-3 text-[0.95rem] leading-7 text-slate-800">
            <span className="kq-mono mt-0.5 w-8 shrink-0 text-xs leading-6 text-slate-400" dir="ltr">
              {level}.{index + 1}
            </span>
            <span className="min-w-0">{topic}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
