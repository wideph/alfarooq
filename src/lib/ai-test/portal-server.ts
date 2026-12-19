import { headers } from "next/headers";

// Portal ke links ka shuru (middleware "x-ai-test-base" header bhejta hai):
//   test domain (kabiliq.com)  → "root" → "/register"
//   main domain                → "/kabiliq" → "/kabiliq/register"
// Andar ka raasta hamesha /ai-test/... hai (src/app/ai-test), visitor ko nazar nahi aata.
export const PUBLIC_PORTAL_PREFIX = "/kabiliq";

export async function getPortalBase(): Promise<string> {
  const value = (await headers()).get("x-ai-test-base");
  if (value === "root") return "";
  return PUBLIC_PORTAL_PREFIX;
}

export function portalPath(base: string, path: string) {
  if (!path || path === "/") return base || "/";
  return `${base}${path}`;
}

// Certificate / QR ka poora link: admin ka test domain (https://kabiliq.com),
// warna isi request ka host + /kabiliq.
export async function getPublicPortalUrl(testDomain: string): Promise<string> {
  if (testDomain) return `https://${testDomain}`;
  try {
    const list = await headers();
    const host = (list.get("x-forwarded-host") || list.get("host") || "").split(",")[0].trim();
    if (!host) return PUBLIC_PORTAL_PREFIX;
    const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
    const proto = (list.get("x-forwarded-proto") || (local ? "http" : "https")).split(",")[0].trim();
    return `${proto}://${host}${PUBLIC_PORTAL_PREFIX}`;
  } catch {
    return PUBLIC_PORTAL_PREFIX;
  }
}
