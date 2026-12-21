"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useLocale, usePortalRawBase, useT } from "@/components/ai-test/portal/PortalProvider";
import { LOCALES, LOCALE_INFO, localeCookie, type Locale } from "@/lib/ai-test/i18n";
import { localizedPath, portalInnerPath } from "@/lib/ai-test/locale-path";

// Har zaban ka apna address ("/ur", "/en", "/ar" + wahi page). Asal <a href> — search
// engine bhi in par chalte hain. Click par cookie "kq_lang" (visitor ki khud chuni hui
// zaban — agli dafa bina zaban ka address isi par khulta hai), phir poora page naye address par.
export function useLocaleLinks() {
  const rawBase = usePortalRawBase();
  const inner = portalInnerPath(usePathname() || "/", rawBase);
  return {
    inner,
    hrefFor: (locale: Locale) => localizedPath(rawBase, locale, inner),
    remember: (locale: Locale) => {
      document.cookie = localeCookie(locale);
    },
  };
}

export default function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const locale = useLocale();
  const t = useT();
  const { inner, hrefFor, remember } = useLocaleLinks();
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

  // Test ke dauran zaban badalne se page dobara load hota (recording rukti) — wahan nahi.
  if (inner === "/test") return null;

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t.common.language}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-3 text-sm font-semibold text-slate-100 transition hover:border-white/35 hover:bg-white/15"
      >
        <Globe className="h-4 w-4 text-[#E3B755]" />
        {!compact && <span className="hidden sm:inline">{LOCALE_INFO[locale].label}</span>}
        <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul
          role="menu"
          className="kq-sheet absolute end-0 z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-[#E4DDCC] bg-[#FFFEFA] p-1.5 text-slate-900 shadow-2xl shadow-black/40"
        >
          {LOCALES.map((item) => (
            <li key={item} role="none">
              <a
                role="menuitem"
                href={hrefFor(item)}
                hrefLang={LOCALE_INFO[item].htmlLang}
                lang={LOCALE_INFO[item].htmlLang}
                dir={LOCALE_INFO[item].dir}
                aria-current={item === locale ? "true" : undefined}
                onClick={() => remember(item)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-start text-sm ${
                  item === locale ? "bg-teal-50 font-bold text-teal-800" : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span>
                  {LOCALE_INFO[item].label}
                  <span className="ms-2 text-xs font-normal text-slate-400">{LOCALE_INFO[item].english}</span>
                </span>
                {item === locale && <Check className="h-4 w-4" />}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Footer: teeno zabanen seedhe links.
export function LanguageLinks({ dark = false }: { dark?: boolean }) {
  const locale = useLocale();
  const { inner, hrefFor, remember } = useLocaleLinks();
  if (inner === "/test") return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {LOCALES.map((item) => {
        const active = item === locale;
        const tone = dark
          ? active
            ? "bg-[#E3B755] text-[#0B1F3A]"
            : "bg-white/10 text-slate-200 hover:bg-white/20"
          : active
            ? "bg-teal-700 text-white"
            : "bg-slate-100 text-slate-600 hover:bg-slate-200";
        return (
          <li key={item}>
            <a
              href={hrefFor(item)}
              hrefLang={LOCALE_INFO[item].htmlLang}
              lang={LOCALE_INFO[item].htmlLang}
              aria-current={active ? "true" : undefined}
              onClick={() => remember(item)}
              className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold transition ${tone}`}
            >
              {LOCALE_INFO[item].label}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
