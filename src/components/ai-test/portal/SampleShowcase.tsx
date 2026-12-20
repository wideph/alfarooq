"use client";

import { useState } from "react";
import { CertificatePreview } from "@/components/ai-test/certificate/CertificateCard";
import { useLocale } from "@/components/ai-test/portal/PortalProvider";
import type { CertificateView } from "@/lib/ai-test/certificates";
import { LOCALES, LOCALE_INFO, type Locale } from "@/lib/ai-test/i18n";

// Certificate page: asal renderer se bana namoona — teeno zabanon mein dekha ja sakta hai
// (ek hi certificate, ek hi number).
export default function SampleShowcase({ view, hint, label }: { view: CertificateView; hint: string; label: string }) {
  const [locale, setLocale] = useState<Locale>(useLocale());
  return (
    <div>
      <div role="tablist" aria-label={label} className="mb-5 flex justify-center">
        <div className="inline-flex rounded-full bg-white/10 p-1 ring-1 ring-white/15">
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
                  selected ? "bg-white text-[#0B1F3A] shadow" : "text-slate-200 hover:text-white"
                }`}
              >
                {LOCALE_INFO[item].label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="rounded-3xl bg-white/[0.06] p-2 ring-1 ring-white/10 sm:p-3">
        <CertificatePreview view={view} locale={locale} className="shadow-2xl shadow-black/40 ring-white/10" />
      </div>
      <p className="mt-4 text-center text-sm leading-6 text-slate-300">{hint}</p>
    </div>
  );
}
