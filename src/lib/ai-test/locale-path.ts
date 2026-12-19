// Zaban URL mein (SEO: har zaban ka apna, crawl hone wala address):
//   Urdu (default)  → "/", "/verify"
//   English         → "/en", "/en/verify"
//   Arabic          → "/ar", "/ar/verify"
// Ye file chhoti rakhi hai (dictionaries import nahi) — middleware bhi isay istemal karta hai.

export const PORTAL_LOCALES = ["ur", "en", "ar"] as const;
export type PortalLocale = (typeof PORTAL_LOCALES)[number];
export const PORTAL_DEFAULT_LOCALE: PortalLocale = "ur";
export const PORTAL_LOCALE_COOKIE = "kq_lang";
// Middleware → server components: is request (URL) ki zaban.
export const PORTAL_LOCALE_HEADER = "x-kq-lang";

export function isPortalLocale(value: unknown): value is PortalLocale {
  return typeof value === "string" && (PORTAL_LOCALES as readonly string[]).includes(value);
}

// "" (Urdu) | "/en" | "/ar"
export function localePrefix(locale: PortalLocale): string {
  return locale === PORTAL_DEFAULT_LOCALE ? "" : `/${locale}`;
}

// "/en/verify/KQ-1" → { locale: "en", path: "/verify/KQ-1" }; "/english" → { locale: null, path: "/english" }
export function splitLocalePath(path: string): { locale: PortalLocale | null; path: string } {
  const match = /^\/(ur|en|ar)(\/.*)?$/.exec(path || "/");
  if (!match) return { locale: null, path: path || "/" };
  return { locale: match[1] as PortalLocale, path: match[2] && match[2] !== "/" ? match[2] : "/" };
}

// Portal ke andar ka raasta ("/verify") → is zaban ka dikhne wala raasta.
//   localizedPath("", "en", "/verify")         → "/en/verify"
//   localizedPath("/kabiliq", "ur", "/")       → "/kabiliq"
//   localizedPath("", "ur", "/")               → "/"
export function localizedPath(rawBase: string, locale: PortalLocale, path: string): string {
  const rest = !path || path === "/" ? "" : path;
  return `${rawBase}${localePrefix(locale)}${rest}` || "/";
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
