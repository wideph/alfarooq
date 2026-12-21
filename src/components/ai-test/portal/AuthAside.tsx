"use client";

import { Award, Check, MonitorPlay, Receipt, ShieldCheck } from "lucide-react";
import { Wordmark } from "@/components/ai-test/portal/Logo";
import { useT } from "@/components/ai-test/portal/PortalProvider";

// Login / register ke saath wala gehra panel (sirf bari screen par) — brand, yaqeen dilane
// wali baatein aur, register par, teen qadam + aage ka safar.

export function LoginAside() {
  const t = useT();
  return (
    <div className="flex min-h-[24rem] flex-col">
      <Wordmark tone="light" />
      <p className="kq-eyebrow mt-9 text-[#E3B755]">{t.common.tagline}</p>
      <h2 className="kq-display kq-h2 mt-3 text-white">{t.home.headline}</h2>
      <ul className="mt-8 space-y-3.5">
        {t.landing.trust.map((item) => (
          <li key={item} className="flex items-center gap-3 text-base text-slate-100">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#E3B755]/20 text-[#F3DC96]">
              <Check className="h-4 w-4" strokeWidth={3} />
            </span>
            {item}
          </li>
        ))}
      </ul>
      <p className="mt-auto flex items-center gap-2 pt-8 text-xs text-[#F3DC96]/90">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        {t.footer.secure}
      </p>
    </div>
  );
}

const NEXT_ICONS = [Receipt, MonitorPlay, Award];

export function RegisterAside({ step }: { step: 1 | 2 | 3 }) {
  const t = useT();
  const labels = [t.register.stepPersonal, t.register.stepProgram, t.register.stepAccount];
  return (
    <div className="flex min-h-[25rem] flex-col">
      <Wordmark tone="light" />
      <h2 className="kq-display kq-h2 mt-7 text-white">{t.register.title}</h2>
      <p className="mt-2 text-sm leading-7 text-slate-300">{t.register.subtitle}</p>

      <ol className="mt-6 space-y-1">
        {labels.map((label, index) => {
          const number = index + 1;
          const done = number < step;
          const active = number === step;
          return (
            <li key={label} className={`flex items-center gap-3.5 rounded-2xl px-3 py-2.5 ${active ? "bg-white/10 ring-1 ring-white/15" : ""}`}>
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-[family-name:var(--font-inter)] text-sm font-bold ${
                  done ? "bg-[#E3B755] text-[#0B1F3A]" : active ? "bg-white text-[#0B1F3A]" : "bg-white/10 text-slate-300"
                }`}
              >
                {done ? <Check className="h-4 w-4" strokeWidth={3} /> : number}
              </span>
              <span className={`text-base ${active ? "font-bold text-white" : done ? "font-semibold text-slate-200" : "text-slate-400"}`}>{label}</span>
            </li>
          );
        })}
      </ol>

      <div className="mt-auto pt-8">
        <p className="kq-label mb-3 text-[#E3B755]">{t.register.nextTitle}</p>
        <ul className="flex flex-wrap gap-2">
          {t.home.steps.slice(1).map((item, index) => {
            const Icon = NEXT_ICONS[index] || Award;
            return (
              <li key={item.title} className="flex items-center gap-2 rounded-full bg-white/[0.07] px-3 py-1.5 text-xs font-semibold text-slate-200 ring-1 ring-white/10">
                <Icon className="h-3.5 w-3.5 text-[#E3B755]" />
                {item.title}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
