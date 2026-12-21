"use client";

import type { CSSProperties } from "react";
import { Check } from "lucide-react";
import { useT } from "@/components/ai-test/portal/PortalProvider";
import { hasArabicScript, splitLevelName } from "@/lib/ai-test/content";
import { LOCALES, LOCALE_INFO, type Locale } from "@/lib/ai-test/i18n";
import type { PublicLevel } from "@/lib/ai-test/levels";

// Student apni qabiliyat ka level chunta hai: 1 sab se aasaan (kam sawal) … 5 sab se
// mushkil (zyada sawal). Mobile par satrein, bari screen par paanch khaane; har ek par
// level ka lafz, mushkil ke nishan aur sawalon ki tadaad.
export default function LevelPicker({
  levels,
  value,
  onChange,
}: {
  levels: PublicLevel[];
  value: number | null;
  onChange: (level: number) => void;
}) {
  const t = useT();
  return (
    <div className="space-y-3">
      <p className="text-sm leading-7 text-slate-600">{t.dashboard.levelIntro}</p>
      <div
        role="radiogroup"
        aria-label={t.register.levelLabel}
        className="grid gap-2 sm:grid-cols-[repeat(var(--kq-cols),minmax(0,1fr))] sm:gap-2.5"
        style={{ "--kq-cols": Math.max(1, levels.length) } as CSSProperties}
      >
        {levels.map((item) => {
          const selected = value === item.level;
          const { tag, label } = splitLevelName(item.name);
          return (
            <button
              key={item.level}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={item.name}
              onClick={() => onChange(item.level)}
              className={`group flex w-full min-w-0 items-center gap-3 rounded-2xl border-2 p-3 text-start transition sm:flex-col sm:items-stretch sm:gap-3 ${
                selected
                  ? "border-teal-600 bg-teal-50/80 shadow-[0_10px_24px_-14px_rgba(15,118,110,.6)]"
                  : "border-[#E4DDCC] bg-white hover:border-[#D8D0BC] hover:bg-[#F8F5EC]"
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span
                  className={`kq-num grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg font-bold transition ${
                    selected ? "bg-teal-700 text-white" : "bg-[#0B1F3A] text-[#E3B755]"
                  }`}
                  dir="ltr"
                >
                  {selected ? <Check className="h-5 w-5" strokeWidth={3} /> : item.level}
                </span>
                <span className="hidden items-end gap-0.5 sm:flex" dir="ltr" aria-hidden>
                  {[1, 2, 3, 4, 5].map((bar) => (
                    <span
                      key={bar}
                      className={`w-1.5 rounded-full ${bar <= item.level ? (selected ? "bg-teal-600" : "bg-slate-500") : "bg-slate-200"}`}
                      style={{ height: `${6 + bar * 4}px` }}
                    />
                  ))}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                {tag && <span className="hidden text-xs font-semibold text-slate-500 sm:block">{tag}</span>}
                <span className="block break-words text-[0.98rem] font-bold leading-6 text-slate-900 sm:text-sm sm:leading-6" dir={hasArabicScript(label) ? "rtl" : "ltr"}>
                  {label}
                </span>
                <span className="block text-xs leading-5 text-slate-500 sm:mt-1">{t.landing.levelQuestions(item.shortCount, item.mcqCount)}</span>
              </span>
              <span className="flex items-end gap-0.5 sm:hidden" dir="ltr" aria-hidden>
                {[1, 2, 3, 4, 5].map((bar) => (
                  <span
                    key={bar}
                    className={`w-1.5 rounded-full ${bar <= item.level ? (selected ? "bg-teal-600" : "bg-slate-500") : "bg-slate-200"}`}
                    style={{ height: `${6 + bar * 4}px` }}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Test (sawalon) ki zaban: Urdu / English / Arabic.
export function TestLanguagePicker({ value, onChange }: { value: Locale | null; onChange: (locale: Locale) => void }) {
  const t = useT();
  return (
    <div className="space-y-2">
      <div role="radiogroup" aria-label={t.register.languageLabel} className="grid grid-cols-3 gap-2 sm:gap-2.5">
        {LOCALES.map((item) => {
          const selected = value === item;
          return (
            <button
              key={item}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(item)}
              className={`relative rounded-2xl border-2 px-3 py-3 text-center transition ${
                selected
                  ? "border-teal-600 bg-teal-50/80 shadow-[0_10px_24px_-14px_rgba(15,118,110,.6)]"
                  : "border-[#E4DDCC] bg-white hover:border-[#D8D0BC] hover:bg-[#F8F5EC]"
              }`}
            >
              {selected && (
                <span className="absolute end-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-teal-700 text-white">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
              )}
              <span lang={LOCALE_INFO[item].htmlLang} className="block text-base font-bold text-slate-900">
                {LOCALE_INFO[item].label}
              </span>
              <span className="block text-xs text-slate-500" dir="ltr">
                {LOCALE_INFO[item].english}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-xs leading-6 text-slate-500">{t.register.languageHint}</p>
    </div>
  );
}
