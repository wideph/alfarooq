// Zaban URL mein (SEO: har zaban ka apna, crawl hone wala address):
//   Urdu     → "/ur", "/ur/verify"
//   English  → "/en", "/en/verify"
//   Arabic   → "/ar", "/ar/verify"
// Bina zaban ka address ("/", "/verify/KQ-…") "auto" hai: middleware visitor ko us ki zaban
// par bhejta hai — pehle us ki apni pasand (cookie "kq_lang", sirf jab us ne khud zaban chuni
// ho), warna mulk: Pakistan → Urdu, Arab mumalik → Arabic, baqi dunya → English
// (docs/ai-test-module/03_SEO_DESIGN.md §6).
// Ye file chhoti rakhi hai (dictionaries import nahi) — middleware bhi isay istemal karta hai.

export const PORTAL_LOCALES = ["ur", "en", "ar"] as const;
export type PortalLocale = (typeof PORTAL_LOCALES)[number];
// Mulk maloom na ho (local / header nahi) aur browser ki zaban bhi na mile to.
export const PORTAL_DEFAULT_LOCALE: PortalLocale = "ur";
// Visitor ki khud chuni hui zaban (zaban ke button / mashware ki patti se) — khud ba khud set nahi hoti.
export const PORTAL_LOCALE_COOKIE = "kq_lang";
// Middleware → server components: is request (URL) ki zaban.
export const PORTAL_LOCALE_HEADER = "x-kq-lang";
// Middleware → layout: mulk ke hisaab se zaban (mashware ki patti ke liye); mulk maloom na ho to nahi.
export const PORTAL_GEO_LOCALE_HEADER = "x-kq-geo-lang";

// Search engine mein aane wale pages (portal ke andar ka raasta) — sitemap, hreflang aur
// middleware ka "noindex" isi list se. Baqi (login, register, dashboard, test, verify ke
// natije) index nahi hote.
export const PORTAL_INDEXABLE_PATHS = ["/", "/programs", "/outline", "/certificate", "/guidelines", "/faq", "/verify", "/privacy"] as const;

// Har course ka outline page ("/outline/civil-technology") bhi index hota hai (sitemap mein alag se).
const OUTLINE_PAGE = /^\/outline\/[a-z0-9-]{1,120}$/;

export function isPortalIndexablePath(path: string): boolean {
  const rest = path || "/";
  return (PORTAL_INDEXABLE_PATHS as readonly string[]).includes(rest) || OUTLINE_PAGE.test(rest);
}

// Outline page ka andar ka raasta.
export function outlinePath(key: string): string {
  return `/outline/${key}`;
}

export function isPortalLocale(value: unknown): value is PortalLocale {
  return typeof value === "string" && (PORTAL_LOCALES as readonly string[]).includes(value);
}

// "/ur" | "/en" | "/ar"
export function localePrefix(locale: PortalLocale): string {
  return `/${locale}`;
}

// "/en/verify/KQ-1" → { locale: "en", path: "/verify/KQ-1" }; "/english" → { locale: null, path: "/english" }
export function splitLocalePath(path: string): { locale: PortalLocale | null; path: string } {
  const match = /^\/(ur|en|ar)(\/.*)?$/.exec(path || "/");
  if (!match) return { locale: null, path: path || "/" };
  return { locale: match[1] as PortalLocale, path: match[2] && match[2] !== "/" ? match[2] : "/" };
}

// Portal ke andar ka raasta ("/verify") → is zaban ka dikhne wala raasta.
//   localizedPath("", "en", "/verify")         → "/en/verify"
//   localizedPath("/kabiliq", "ur", "/")       → "/kabiliq/ur"
//   localizedPath("", "ur", "/")               → "/ur"
export function localizedPath(rawBase: string, locale: PortalLocale, path: string): string {
  const rest = !path || path === "/" ? "" : path;
  return `${rawBase}${localePrefix(locale)}${rest}`;
}

// Bina zaban ka ("auto") raasta — certificate ke QR / share links aur hreflang "x-default".
//   autoPath("", "/verify") → "/verify";  autoPath("", "/") → "/";  autoPath("/kabiliq", "/") → "/kabiliq"
export function autoPath(rawBase: string, path: string): string {
  const rest = !path || path === "/" ? "" : path;
  return `${rawBase}${rest}` || "/";
}

// Browser ka pathname → portal ke andar ka raasta (base aur zaban hata kar).
// Server render par Next kabhi andar ka raasta ("/ai-test/verify") bhi de sakta hai — woh bhi theek.
const INTERNAL_PREFIX = "/ai-test";

export function portalInnerPath(pathname: string, rawBase: string): string {
  let rest = pathname || "/";
  for (const prefix of [INTERNAL_PREFIX, rawBase]) {
    if (prefix && (rest === prefix || rest.startsWith(`${prefix}/`))) {
      rest = rest.slice(prefix.length) || "/";
      break;
    }
  }
  return splitLocalePath(rest).path;
}

// API ko page ki zaban: browser har request ke saath "Referer" bhejta hai
// ("https://www.kabiliq.com/ar/register") — us ke raaste se zaban.
export function localeFromReferer(referer: string | null | undefined): PortalLocale | null {
  if (!referer) return null;
  try {
    const path = new URL(referer).pathname;
    for (const base of ["/kabiliq", ""]) {
      if (base && !(path === base || path.startsWith(`${base}/`))) continue;
      const locale = splitLocalePath(path.slice(base.length) || "/").locale;
      if (locale) return locale;
    }
  } catch {
    // ghalat Referer
  }
  return null;
}

// ── Mulk ke hisaab se pehli zaban ────────────────────────────────────────────
// Arab League ke mumalik (ISO 3166-1 alpha-2).
const ARABIC_COUNTRIES = new Set([
  "SA", "AE", "QA", "KW", "BH", "OM", "YE", "IQ", "JO", "LB", "SY", "PS", "EG", "LY", "TN", "DZ", "MA", "SD", "MR", "SO", "DJ", "KM",
]);

// Pakistan → Urdu, Arab mumalik → Arabic, baqi dunya → English. Mulk maloom na ho → null.
export function localeForCountry(country: string | null | undefined): PortalLocale | null {
  const code = (country || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;
  if (code === "PK") return "ur";
  if (ARABIC_COUNTRIES.has(code)) return "ar";
  return "en";
}

// "ar-SA,ar;q=0.9,en;q=0.8" → "ar" (sirf tab jab mulk maloom na ho).
export function localeFromAcceptLanguage(header: string | null | undefined): PortalLocale | null {
  const ranked = (header || "")
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const quality = params.map((item) => /^\s*q=([0-9.]+)\s*$/.exec(item)?.[1]).find(Boolean);
      const q = quality === undefined ? 1 : Number(quality);
      return { lang: tag.trim().toLowerCase().split("-")[0], q: Number.isFinite(q) ? q : 0, index };
    })
    .filter((item) => item.lang && item.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  for (const item of ranked) {
    if (isPortalLocale(item.lang)) return item.lang;
  }
  return null;
}

// Bina zaban ke address par kaun si zaban: 1) visitor ki apni pasand (cookie),
// 2) mulk, 3) browser ki zaban, 4) Urdu.
export function pickAutoLocale(input: {
  cookie?: string | null;
  country?: string | null;
  acceptLanguage?: string | null;
}): PortalLocale {
  if (isPortalLocale(input.cookie)) return input.cookie;
  return localeForCountry(input.country) || localeFromAcceptLanguage(input.acceptLanguage) || PORTAL_DEFAULT_LOCALE;
}
