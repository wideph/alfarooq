"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { analyticsPageFields } from "@/lib/ai-test/analytics";

// Google Analytics (GA4) — sirf tab jab layout ko ID mile (Vercel env KABILIQ_GA_ID, sirf asal domain par).
// Ehtiyatein (docs/ai-test-module/03_SEO_DESIGN.md §8.2):
//   • ishtihar / personalisation ki ijazat hamesha "denied" (hum ishtihar nahi chalate);
//   • Europe (EEA / UK / Switzerland) mein analytics cookies bhi "denied" — wahan GA cookie ke baghair ginta hai;
//   • certificate ka number kabhi Google ko nahi jata: page ka address `gtag("set", …)` se pehle hi saaf kar ke
//     ("/verify/KQ-…" → "/verify/result") har hit par lagta hai — page_view, scroll, clicks sab par.
//     (Live par dekha gaya: `send_page_view: false` ke bawajood Google ka tag pehla page_view khud bhejta tha, aur
//     woh browser ka asal address — number samet — le jata tha. Ab pehla page_view wahi apna hai, magar saaf address
//     ke saath; is liye hum khud sirf baad ke (andar ke) page badalne par page_view bhejte hain.)

declare global {
  interface Window {
    dataLayer?: unknown[];
    kqGaReady?: string;
  }
}

const NO_COOKIE_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO",
  "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH",
];

function gtag(...args: unknown[]) {
  window.dataLayer = window.dataLayer || [];
  // gtag.js "arguments" jaisi cheez hi samajhta hai (array nahi).
  // eslint-disable-next-line prefer-rest-params
  (function push() { window.dataLayer!.push(arguments); })(...(args as []));
}

export default function Analytics({ id }: { id: string }) {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    const first = window.kqGaReady !== id;
    // Andar ke page badalne par referrer = pichla (saaf) page.
    const referrer = first ? document.referrer : lastPath.current ? `${window.location.origin}${lastPath.current}` : "";
    const fields = analyticsPageFields(window.location, referrer);
    // Har aane wale hit ke liye saaf address — config se bhi pehle.
    gtag("set", fields);
    if (first) {
      window.kqGaReady = id;
      gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
      gtag("consent", "default", { analytics_storage: "denied", region: NO_COOKIE_REGIONS });
      gtag("js", new Date());
      // Pehla page_view config khud bhejta hai (saaf address ke saath — upar `set` aur yahan dono).
      gtag("config", id, { ...fields, allow_google_signals: false, allow_ad_personalization_signals: false });
    } else if (lastPath.current !== window.location.pathname) {
      gtag("event", "page_view", { ...fields, page_title: document.title });
    }
    lastPath.current = window.location.pathname;
  }, [id, pathname]);

  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />;
}
