"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { analyticsPagePath } from "@/lib/ai-test/analytics";

// Google Analytics (GA4) — sirf tab jab layout ko ID mile (Vercel env KABILIQ_GA_ID, sirf asal domain par).
// Ehtiyatein (docs/ai-test-module/03_SEO_DESIGN.md §8):
//   • ishtihar / personalisation ki ijazat hamesha "denied" (hum ishtihar nahi chalate);
//   • Europe (EEA / UK / Switzerland) mein analytics cookies bhi "denied" — wahan GA cookie ke baghair ginta hai;
//   • page ka address khud bheja jata hai aur certificate ka number us mein se nikal diya jata hai
//     ("/verify/KQ-…" → "/verify/result") — kisi ka number Google ko nahi jata.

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

  useEffect(() => {
    if (window.kqGaReady !== id) {
      window.kqGaReady = id;
      gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
      gtag("consent", "default", { analytics_storage: "denied", region: NO_COOKIE_REGIONS });
      gtag("js", new Date());
      gtag("config", id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
    }
    const path = analyticsPagePath(pathname || "/");
    gtag("event", "page_view", { page_path: path, page_location: `${window.location.origin}${path}`, page_title: document.title });
  }, [id, pathname]);

  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />;
}
