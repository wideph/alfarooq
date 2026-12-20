import { headers } from "next/headers";
import { isLocale } from "@/lib/ai-test/i18n";
import { PORTAL_LOCALE_HEADER, localePrefix } from "@/lib/ai-test/locale-path";

// Portal ke links ka shuru (middleware "x-ai-test-base" + "x-kq-lang" headers bhejta hai):
//   test domain (kabiliq.com)  → ""          → "/ur/register", English "/en/register"
//   main domain                → "/kabiliq"  → "/kabiliq/ur/register", Arabic "/kabiliq/ar/register"
// Andar ka raasta hamesha /ai-test/... hai (src/app/ai-test), visitor ko nazar nahi aata.
export const PUBLIC_PORTAL_PREFIX = "/kabiliq";

// Zaban ke baghair: "" (test domain) ya "/kabiliq".
export async function getPortalRawBase(): Promise<string> {
  const value = (await headers()).get("x-ai-test-base");
  if (value === "root") return "";
  return PUBLIC_PORTAL_PREFIX;
}

// Links ke liye: raw base + is request ki zaban ("/ur", "/en", "/kabiliq/ar"...).
export async function getPortalBase(): Promise<string> {
  const list = await headers();
  const raw = list.get("x-ai-test-base") === "root" ? "" : PUBLIC_PORTAL_PREFIX;
  const locale = list.get(PORTAL_LOCALE_HEADER);
  return `${raw}${isLocale(locale) ? localePrefix(locale) : ""}`;
}

export function portalPath(base: string, path: string) {
  if (!path || path === "/") return base || "/";
  return `${base}${path}`;
}

// Is request ka origin ("https://www.kabiliq.com") — canonical / hreflang / sitemap ke liye.
export async function getRequestOrigin(): Promise<string> {
  try {
    const list = await headers();
    const host = (list.get("x-forwarded-host") || list.get("host") || "").split(",")[0].trim();
    if (!host) return "";
    const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
    const proto = (list.get("x-forwarded-proto") || (local ? "http" : "https")).split(",")[0].trim();
    return `${proto}://${host}`;
  } catch {
    return "";
  }
}

// Certificate / QR ka poora link: admin ka test domain (https://kabiliq.com),
// warna isi request ka host + /kabiliq. Zaban ke baghair ("auto") — kholne wale ke
// mulk / pasand ki zaban mein khulta hai (Pakistan → Urdu, Arab mumalik → Arabic, baqi → English).
export async function getPublicPortalUrl(testDomain: string): Promise<string> {
  if (testDomain) return `https://${testDomain}`;
  const origin = await getRequestOrigin();
  return origin ? `${origin}${PUBLIC_PORTAL_PREFIX}` : PUBLIC_PORTAL_PREFIX;
}
