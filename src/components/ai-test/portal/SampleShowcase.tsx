"use client";

import { useEffect, useRef, useState } from "react";
import { CertificatePreview } from "@/components/ai-test/certificate/CertificateCard";
import { useLocale } from "@/components/ai-test/portal/PortalProvider";
import type { CertificateView } from "@/lib/ai-test/certificates";
import { LOCALES, LOCALE_INFO, type Locale } from "@/lib/ai-test/i18n";

// Asal renderer se bana namoone ka certificate ("SAMPLE" mohr ke saath) — teeno zabanon mein dekha ja sakta hai
// (ek hi certificate, ek hi number). `lazy`: canvas + fonts bhari hain, is liye tab banta hai jab hissa
// screen ke qareeb aaye (home page).
export default function SampleShowcase({ view, hint, label, lazy = false }: { view: CertificateView; hint: string; label: string; lazy?: boolean }) {
  const [locale, setLocale] = useState<Locale>(useLocale());
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(!lazy);

  useEffect(() => {
    const node = boxRef.current;
    if (!node || visible) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "500px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div>
      <div role="tablist" aria-label={label} className="mb-4 flex justify-center">
        <div className="inline-flex rounded-full bg-white/[0.07] p-1 ring-1 ring-white/15">
          {LOCALES.map((item) => {
            const selected = item === locale;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={selected}
                lang={LOCALE_INFO[item].htmlLang}
                onClick={() => setLocale(item)}
                className={`min-h-10 rounded-full px-4 text-sm font-bold transition sm:px-5 ${
                  selected ? "bg-[#E3B755] text-[#0B1F3A] shadow" : "text-slate-200 hover:text-white"
                }`}
              >
                {LOCALE_INFO[item].label}
              </button>
            );
          })}
        </div>
      </div>
      <div ref={boxRef} className="relative">
        <div className="absolute -inset-5 -z-10 rounded-[2rem] bg-teal-400/15 blur-3xl" aria-hidden />
        <div className="aspect-[1754/1240] w-full">
          {visible ? (
            <CertificatePreview view={view} locale={locale} className="shadow-2xl shadow-black/60 ring-[#E3B755]/40" />
          ) : (
            <div className="h-full w-full rounded-xl bg-[#FFFDF6]/90 ring-1 ring-[#E3B755]/40" />
          )}
        </div>
      </div>
      <p className="mt-4 text-center text-sm leading-6 text-slate-300">{hint}</p>
    </div>
  );
}
