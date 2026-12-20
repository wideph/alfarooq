import type { Metadata } from "next";
import { LOCALES, type Locale } from "@/lib/ai-test/i18n";
import { PORTAL_INDEXABLE_PATHS, autoPath, localizedPath } from "@/lib/ai-test/locale-path";
import { getPortalRawBase, getRequestOrigin } from "@/lib/ai-test/portal-server";

// Kabiliq portal ka SEO (docs/ai-test-module/03_SEO_DESIGN.md):
// har zaban ka apna address ("/ur", "/en", "/ar"), canonical + hreflang, Open Graph /
// Twitter card, JSON-LD. Index sirf test domain par (main domain ka /kabiliq noindex).

export const SITE_NAME = "Kabiliq";
export const OG_IMAGE_PATH = "/og-image.png";
// Sitemap / hreflang mein aane wale pages (portal ke andar ka raasta).
export const INDEXABLE_PATHS = PORTAL_INDEXABLE_PATHS;

const OG_LOCALES: Record<Locale, string> = { ur: "ur_PK", en: "en_US", ar: "ar_AR" };

export type SeoContext = { origin: string; rawBase: string };

export async function getSeoContext(): Promise<SeoContext> {
  const [origin, rawBase] = await Promise.all([getRequestOrigin(), getPortalRawBase()]);
  return { origin, rawBase };
}

// "https://www.kabiliq.com/en/verify" (home: ".../ur", ".../en", ".../ar").
export function absoluteUrl(context: SeoContext, locale: Locale, path: string) {
  return `${context.origin}${localizedPath(context.rawBase, locale, path)}`;
}

// hreflang: ur / en / ar + x-default. x-default = bina zaban ka address, jo khud visitor ke
// mulk / pasand ki zaban par bhejta hai (Google ka batao hua tareeqa: jahan koi zaban na mile wahan yahi).
export function languageAlternates(context: SeoContext, path: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const locale of LOCALES) map[locale] = absoluteUrl(context, locale, path);
  map["x-default"] = `${context.origin}${autoPath(context.rawBase, path)}`;
  return map;
}

export async function portalMetadata(options: {
  locale: Locale;
  path: string;
  title: string;
  description: string;
  // false: dashboard / login jaise pages (canonical + hreflang nahi).
  index?: boolean;
  absoluteTitle?: boolean;
}): Promise<Metadata> {
  const context = await getSeoContext();
  // Main domain ka /kabiliq sirf raasta hai — asal (index hone wala) address test domain.
  const index = Boolean(options.index) && context.rawBase === "";
  const url = absoluteUrl(context, options.locale, options.path);
  const image = `${context.origin}${context.rawBase}${OG_IMAGE_PATH}`;
  return {
    title: options.absoluteTitle ? { absolute: options.title } : options.title,
    description: options.description,
    robots: index
      ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } }
      : { index: false, follow: false },
    ...(options.index
      ? { alternates: { canonical: url, languages: languageAlternates(context, options.path) } }
      : {}),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: options.title,
      description: options.description,
      url,
      locale: OG_LOCALES[options.locale],
      alternateLocale: LOCALES.filter((item) => item !== options.locale).map((item) => OG_LOCALES[item]),
      images: [{ url: image, width: 1200, height: 630, alt: "Kabiliq — Skills Assessment & Certification" }],
    },
    twitter: { card: "summary_large_image", title: options.title, description: options.description, images: [image] },
  };
}

// Google ke natije mein raasta ("Kabiliq › Programs") — andar ke pages ka JSON-LD.
export function breadcrumbLd(context: SeoContext, locale: Locale, items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(context, locale, item.path),
    })),
  };
}

// Google Analytics ka measurement ID (Vercel env KABILIQ_GA_ID, misal "G-ABC123XYZ") — sirf
// asal (test) domain par; set na ho to Analytics band (privacy page bhi yahi dekhta hai).
export function analyticsId(rawBase: string): string {
  const value = (process.env.KABILIQ_GA_ID || "").trim();
  return rawBase === "" && /^G-[A-Z0-9]{4,16}$/.test(value) ? value : "";
}

// <script type="application/ld+json"> ka mawaad ("<" escape — text kabhi tag na ban sake).
export function jsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
