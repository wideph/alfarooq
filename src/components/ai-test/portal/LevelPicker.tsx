"use client";

import { CheckCircle2 } from "lucide-react";
import { useT } from "@/components/ai-test/portal/PortalProvider";
import { LOCALES, LOCALE_INFO, type Locale } from "@/lib/ai-test/i18n";
import type { PublicLevel } from "@/lib/ai-test/levels";

// Student apni qabiliyat ka level chunta hai: 1 sab se aasaan (kam sawal) … 5
// sab se mushkil (zyada sawal). Har card par sawalon ki tadaad + mushkil ke nishan.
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
      <div role="radiogroup" aria-label={t.register.levelLabel} className="grid gap-2.5 sm:grid-cols-2">
        {levels.map((item) => {
          const selected = value === item.level;
          return (
            <button
              key={item.level}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(item.level)}
              className={`flex w-full items-start gap-3 rounded-2xl border-2 p-3.5 text-start transition ${
                selected
                  ? "border-teal-600 bg-teal-50/70 shadow-sm"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <span
                className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl text-base font-bold ${
                  selected ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                {selected ? <CheckCircle2 className="h-5 w-5" /> : item.level}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.95rem] font-bold text-slate-900">{item.name}</span>
                {item.studentNote && (
                  <span dir="auto" className="block text-start text-sm leading-6 text-slate-600">
                    {item.studentNote}
                  </span>
                )}
                <span className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">{t.dashboard.questionsCount(item.shortCount, item.mcqCount)}</span>
                  <span className="flex gap-0.5" dir="ltr" aria-hidden>
                    {[1, 2, 3, 4, 5].map((dot) => (
                      <span
                        key={dot}
                        className={`h-1.5 w-3 rounded-full ${dot <= item.level ? (selected ? "bg-teal-600" : "bg-slate-500") : "bg-slate-200"}`}
                      />
                    ))}
                  </span>
                </span>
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
      <div role="radiogroup" aria-label={t.register.languageLabel} className="grid grid-cols-3 gap-2.5">
        {LOCALES.map((item) => {
          const selected = value === item;
          return (
            <button
              key={item}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(item)}
              className={`rounded-2xl border-2 px-3 py-3 text-center transition ${
                selected ? "border-teal-600 bg-teal-50/70" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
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
