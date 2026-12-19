"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useLocale, useT } from "@/components/ai-test/portal/PortalProvider";
import { LOCALES, LOCALE_INFO, localeCookie, type Locale } from "@/lib/ai-test/i18n";

// Zaban badlo: cookie "kq_lang" + server components dobara (dir / lang / texts).
export function useSwitchLocale() {
  const router = useRouter();
  return (locale: Locale) => {
    document.cookie = localeCookie(locale);
    router.refresh();
  };
}

export default function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const locale = useLocale();
  const t = useT();
  const switchLocale = useSwitchLocale();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t.common.language}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
      >
        <Globe className="h-4 w-4 text-teal-700" />
        {!compact && <span>{LOCALE_INFO[locale].label}</span>}
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>
      {open && (
        <ul
          role="listbox"
          className="absolute end-0 z-50 mt-2 w-44 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1 shadow-xl"
        >
          {LOCALES.map((item) => (
            <li key={item}>
              <button
                type="button"
                role="option"
                aria-selected={item === locale}
                lang={LOCALE_INFO[item].htmlLang}
                dir={LOCALE_INFO[item].dir}
                onClick={() => {
                  setOpen(false);
                  if (item !== locale) switchLocale(item);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-sm ${
                  item === locale ? "bg-teal-50 font-bold text-teal-800" : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span>{LOCALE_INFO[item].label}</span>
                {item === locale && <Check className="h-4 w-4" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Footer: teeno zabanen seedhe button.
export function LanguageLinks() {
  const locale = useLocale();
  const switchLocale = useSwitchLocale();
  return (
    <ul className="flex flex-wrap gap-2">
      {LOCALES.map((item) => (
        <li key={item}>
          <button
            type="button"
            lang={LOCALE_INFO[item].htmlLang}
            onClick={() => item !== locale && switchLocale(item)}
            aria-pressed={item === locale}
            className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              item === locale ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {LOCALE_INFO[item].label}
          </button>
        </li>
      ))}
    </ul>
  );
}
