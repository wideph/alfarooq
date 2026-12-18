"use client";

import { CheckCircle2 } from "lucide-react";
import type { PublicLevel } from "@/lib/ai-test/levels";

// Student apni qabiliyat ka level chunta hai: 1 sab se aasaan (kam sawal) … 5
// sab se mushkil (zyada sawal). Har card par sawalon ki tadaad bhi.
export default function LevelPicker({
  levels,
  value,
  onChange,
}: {
  levels: PublicLevel[];
  value: number | null;
  onChange: (level: number) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm leading-7 text-slate-600">
        لیول 1 سب سے آسان اور لیول 5 سب سے مشکل ہے۔ جتنا اونچا لیول، اتنے زیادہ اور مشکل سوال۔ اپنی اصل قابلیت کے مطابق لیول منتخب کریں۔
      </p>
      <div role="radiogroup" className="grid gap-2">
        {levels.map((item) => {
          const selected = value === item.level;
          return (
            <button
              key={item.level}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(item.level)}
              className={`flex w-full items-start gap-3 rounded-2xl border-2 p-3 text-right transition ${
                selected ? "border-emerald-500 bg-emerald-50" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base font-bold ${
                  selected ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                {selected ? <CheckCircle2 className="h-5 w-5" /> : item.level}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-bold text-slate-900">{item.name}</span>
                {item.studentNote && <span className="block text-sm leading-7 text-slate-600">{item.studentNote}</span>}
                <span className="mt-1 block text-xs text-slate-500">
                  سوالات: {item.shortCount} زبانی + {item.mcqCount} MCQ
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
