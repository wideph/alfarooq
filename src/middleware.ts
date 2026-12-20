import { NextRequest, NextResponse, type NextFetchEvent } from "next/server";
import {
  PORTAL_DEFAULT_LOCALE,
  PORTAL_GEO_LOCALE_HEADER,
  PORTAL_LOCALE_COOKIE,
  PORTAL_LOCALE_HEADER,
  isPortalIndexablePath,
  localeForCountry,
  pickAutoLocale,
  splitLocalePath,
} from "@/lib/ai-test/locale-path";

// Canonical-host redirect is OPT-IN per deployment: it only runs when the
// Vercel project sets NEXT_PUBLIC_SITE_URL (or SITE_PUBLIC_URL). A hardcoded
// fallback here once made every other project deployed from this codebase
// redirect to the wrong domain.
const CANONICAL_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_PUBLIC_URL || "";

function parseCanonical(value: string) {
  try {
    return value ? new URL(value) : null;
  } catch {
    return null;
  }
}

// ── Kabiliq Test portal ka alag domain (docs/ai-test-module/00_PLAN.md §2) ─
// Admin panel se set domain /api/ai-test/host se aata hai (CDN cache 15s).
// Isolate ki memory: 15s tak seedha; 15–60s purana ho to purana + peeche
// refresh; 60s se purana ho to pehle taaza lo. (Pehle sirf peeche refresh tha:
// kam traffic par naya domain kai minute / kai reload tak main site dikhata.)
// Andar ka raasta (src/app/ai-test) — visitor ko nazar nahi aata. Main domain
// par dikhne wala raasta /kabiliq (purana /ai-test → 308). Test domain par "/".
const AI_TEST_PREFIX = "/ai-test";
const PUBLIC_PREFIX = "/kabiliq";
const AI_TEST_HOST_PATH = "/api/ai-test/host";
const HOST_CACHE_MS = 15_000;
const HOST_MAX_STALE_MS = 60_000;
let testHostCache: { value: string; at: number } | null = null;
let testHostInflight: Promise<string> | null = null;

async function fetchTestHost(origin: string): Promise<string> {
  try {
    const response = await fetch(`${origin}${AI_TEST_HOST_PATH}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) throw new Error(`host ${response.status}`);
    const data = (await response.json()) as { testDomain?: string };
    const value = String(data.testDomain || "").toLowerCase();
    testHostCache = { value, at: Date.now() };
    return value;
  } catch {
    // Nakaami par bhi waqt likh lo: har request 2.5s intezar na kare.
    testHostCache = { value: testHostCache?.value ?? "", at: Date.now() };
    return testHostCache.value;
  }
}

async function getTestHost(request: NextRequest, event: NextFetchEvent): Promise<string> {
  const origin = request.nextUrl.origin;
  const refresh = () => {
    if (!testHostInflight) {
      testHostInflight = fetchTestHost(origin).finally(() => {
        testHostInflight = null;
      });
    }
    return testHostInflight;
  };
  if (testHostCache) {
    const age = Date.now() - testHostCache.at;
    if (age <= HOST_MAX_STALE_MS) {
      if (age > HOST_CACHE_MS) event.waitUntil(refresh());
      return testHostCache.value;
    }
  }
  return refresh();
}

function isLocalOrPreviewHost(host: string) {
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".vercel.app") ||
    host.endsWith(".local")
  );
}

function hasFileExtension(path: string) {
  // 12 tak: ".webmanifest" bhi file hai.
  return /\/[^/]+\.[a-zA-Z0-9]{1,12}$/.test(path);
}

function hasPrefix(path: string, prefix: string) {
  return path === prefix || path.startsWith(`${prefix}/`);
}

function isAiTestPath(path: string) {
  return hasPrefix(path, AI_TEST_PREFIX);
}

function isPortalPath(path: string) {
  return hasPrefix(path, AI_TEST_PREFIX) || hasPrefix(path, PUBLIC_PREFIX);
}

// "/kabiliq/register" → "/register"
function stripPortalPrefix(path: string) {
  const prefix = hasPrefix(path, AI_TEST_PREFIX) ? AI_TEST_PREFIX : PUBLIC_PREFIX;
  return path.slice(prefix.length) || "/";
}

// Test domain ki apni SEO files (src/app/ai-test/<naam>/route.ts) — warna yahan
// main website ki robots.txt / sitemap / favicon aati. Value = portal ke andar ka raasta.
const PORTAL_ROOT_FILES = new Map([
  ["/robots.txt", "/robots.txt"],
  ["/sitemap.xml", "/sitemap.xml"],
  ["/manifest.webmanifest", "/manifest.webmanifest"],
  ["/og-image.png", "/og-image.png"],
  ["/favicon.ico", "/icon/48"],
]);

// Portal ki tasveerein ("/icon/192") — zaban nahi, redirect nahi, "noindex" bhi nahi:
// Google favicon / logo sirf tab dikhata hai jab tasveer crawl aur index ho sake.
function isPortalAsset(path: string) {
  return hasFileExtension(path) || /^\/icon\/\d+$/.test(path);
}

// Vercel har request par visitor ka mulk bhejta hai (ISO code, misal "PK").
const COUNTRY_HEADER = "x-vercel-ip-country";

// "kabiliq.com" aur "www.kabiliq.com" ek hi test domain: Vercel aksar ek ko
// doosre par 308 karta hai (admin ne bina www likha, visitor www par pahunchta
// tha → main website). Admin jo bhi likhe, dono par portal.
function isTestHost(host: string, testHost: string) {
  const bare = (value: string) => value.replace(/^www\./, "");
  return Boolean(testHost) && bare(host) === bare(testHost);
}

// Admin "Domain check" isi header se pehchanta hai ke jawab portal ka hai.
const PORTAL_HEADER = "x-ai-test-portal";

function withNoIndex(response: NextResponse, path: string) {
  // Data and admin surfaces must never be indexed or cached off-site, so the
  // course / Q&A payloads cannot be picked up by search or Meta crawlers.
  if (path.startsWith("/api") || path.startsWith("/admin") || isPortalPath(path)) {
    response.headers.set("X-Robots-Tag", "noindex, noarchive, nosnippet");
  }
  return response;
}

// Portal ka ek page: zaban URL mein ("/ur/...", "/en/...", "/ar/..."), andar /ai-test/...
// par rewrite. publicPrefix: "" (test domain) ya "/kabiliq" (main domain).
//   /x      → /<zaban>/x (307): bina zaban ka address "auto" hai — visitor ki apni pasand
//             (cookie "kq_lang"), warna mulk (Pakistan → ur, Arab mumalik → ar, baqi → en).
//             Certificate ke QR / verify links bhi isi tarah us mulk ki zaban mein khulte hain.
//   /en/x   → rewrite (zaban wale address kabhi redirect nahi hote — search engine teeno ko alag parhta hai).
function portalPage(request: NextRequest, publicPrefix: "" | typeof PUBLIC_PREFIX, inner: string) {
  const { locale: urlLocale, path: rest } = splitLocalePath(inner);
  const asset = isPortalAsset(rest);
  const suffix = rest === "/" ? "" : rest;
  const country = request.headers.get(COUNTRY_HEADER);

  if (!urlLocale && !asset && (request.method === "GET" || request.method === "HEAD")) {
    const target = pickAutoLocale({
      cookie: request.cookies.get(PORTAL_LOCALE_COOKIE)?.value,
      country,
      acceptLanguage: request.headers.get("accept-language"),
    });
    const url = request.nextUrl.clone();
    url.pathname = `${publicPrefix}/${target}${suffix}`;
    const response = NextResponse.redirect(url, 307);
    // Har visitor ka jawab alag (mulk / cookie) — kahin cache na ho.
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Vary", "Cookie, Accept-Language");
    response.headers.set(PORTAL_HEADER, "1");
    return response;
  }

  const url = request.nextUrl.clone();
  url.pathname = `${AI_TEST_PREFIX}${suffix}`;
  const headers = new Headers(request.headers);
  headers.set("x-ai-test-base", publicPrefix || "root");
  headers.set(PORTAL_LOCALE_HEADER, urlLocale || PORTAL_DEFAULT_LOCALE);
  // Layout ko: is mulk ki zaban (page kisi aur zaban mein ho to "apni zaban mein dekhein" ka mashwara).
  const geoLocale = localeForCountry(country);
  if (geoLocale) headers.set(PORTAL_GEO_LOCALE_HEADER, geoLocale);
  else headers.delete(PORTAL_GEO_LOCALE_HEADER);
  const response = NextResponse.rewrite(url, { request: { headers } });
  // Main domain ka /kabiliq kabhi index nahi (asal address test domain hai). Tasveerein (icon) hamesha index ho sakti hain.
  if (!asset && (publicPrefix || !isPortalIndexablePath(rest))) {
    response.headers.set("X-Robots-Tag", "noindex, noarchive, nosnippet");
  }
  response.headers.set(PORTAL_HEADER, "1");
  return response;
}

export async function middleware(request: NextRequest, event: NextFetchEvent) {
  const canonical = parseCanonical(CANONICAL_SITE_URL);
  const host = (request.headers.get("host") || request.nextUrl.host).split(":")[0].toLowerCase();
  const acceptsHtml = request.headers.get("accept")?.includes("text/html");
  const path = request.nextUrl.pathname;

  // API / static files: test domain ka koi asar nahi (lookup bhi nahi) — siwaye
  // portal ki apni SEO files ke (robots.txt, sitemap.xml...).
  const portalFile = PORTAL_ROOT_FILES.get(path);
  const skipTestLookup = !portalFile && (path.startsWith("/api/") || path.startsWith("/_next/") || hasFileExtension(path));
  const testHost = skipTestLookup ? "" : await getTestHost(request, event);

  if (isTestHost(host, testHost)) {
    if (portalFile) {
      const url = request.nextUrl.clone();
      url.pathname = `${AI_TEST_PREFIX}${portalFile}`;
      const headers = new Headers(request.headers);
      headers.set("x-ai-test-base", "root");
      const response = NextResponse.rewrite(url, { request: { headers } });
      response.headers.set(PORTAL_HEADER, "1");
      return response;
    }
    // Test domain par /kabiliq/x ya /ai-test/x → saaf raasta /x.
    if (isPortalPath(path)) {
      const url = request.nextUrl.clone();
      url.pathname = stripPortalPrefix(path);
      return NextResponse.redirect(url, 308);
    }
    // Test portal ka domain: "/x" → "/ai-test/x" (URL wahi rehta hai).
    return portalPage(request, "", path);
  }

  if (testHost && isPortalPath(path) && !isLocalOrPreviewHost(host)) {
    // Main domain par /kabiliq (ya purana /ai-test) → alag test domain.
    const target = new URL(`https://${testHost}`);
    target.pathname = stripPortalPrefix(path);
    target.search = request.nextUrl.search;
    return NextResponse.redirect(target, 307);
  }

  if (isAiTestPath(path)) {
    // Purana raasta → /kabiliq/... (naam har jagah Kabiliq).
    const url = request.nextUrl.clone();
    url.pathname = `${PUBLIC_PREFIX}${path.slice(AI_TEST_PREFIX.length)}`;
    return NextResponse.redirect(url, 308);
  }

  if (hasPrefix(path, PUBLIC_PREFIX)) {
    // Main domain: /kabiliq/x → andar /ai-test/x (links /kabiliq ke saath).
    return portalPage(request, PUBLIC_PREFIX, path.slice(PUBLIC_PREFIX.length) || "/");
  }

  if (
    canonical &&
    acceptsHtml &&
    host.endsWith(".vercel.app") &&
    host !== canonical.hostname
  ) {
    const url = new URL(request.nextUrl.pathname + request.nextUrl.search, canonical);
    return NextResponse.redirect(url, 308);
  }

  return withNoIndex(NextResponse.next(), path);
}

export const config = {
  // favicon.ico bhi: test domain par Kabiliq ka nishan (main website ka nahi).
  matcher: ["/((?!_next/static|_next/image).*)"],
};
