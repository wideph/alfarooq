import { NextRequest, NextResponse, type NextFetchEvent } from "next/server";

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

// ── AI Test portal ka alag domain (docs/ai-test-module/00_PLAN.md §2) ──────
// Admin panel se set domain /api/ai-test/host se aata hai (CDN cache 15s).
// Isolate ki memory: 15s tak seedha; 15–60s purana ho to purana + peeche
// refresh; 60s se purana ho to pehle taaza lo. (Pehle sirf peeche refresh tha:
// kam traffic par naya domain kai minute / kai reload tak main site dikhata.)
const AI_TEST_PREFIX = "/ai-test";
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
  return /\/[^/]+\.[a-zA-Z0-9]{1,8}$/.test(path);
}

function isAiTestPath(path: string) {
  return path === AI_TEST_PREFIX || path.startsWith(`${AI_TEST_PREFIX}/`);
}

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
  if (path.startsWith("/api") || path.startsWith("/admin") || isAiTestPath(path)) {
    response.headers.set("X-Robots-Tag", "noindex, noarchive, nosnippet");
  }
  return response;
}

export async function middleware(request: NextRequest, event: NextFetchEvent) {
  const canonical = parseCanonical(CANONICAL_SITE_URL);
  const host = (request.headers.get("host") || request.nextUrl.host).split(":")[0].toLowerCase();
  const acceptsHtml = request.headers.get("accept")?.includes("text/html");
  const path = request.nextUrl.pathname;

  // API / static files: AI test domain ka koi asar nahi (lookup bhi nahi).
  const skipTestLookup = path.startsWith("/api/") || path.startsWith("/_next/") || hasFileExtension(path);
  const testHost = skipTestLookup ? "" : await getTestHost(request, event);

  if (isTestHost(host, testHost)) {
    // Test portal ka domain: "/x" → "/ai-test/x" (URL wahi rehta hai).
    if (isAiTestPath(path)) {
      const response = withNoIndex(NextResponse.next(), path);
      response.headers.set(PORTAL_HEADER, "1");
      return response;
    }
    const url = request.nextUrl.clone();
    url.pathname = path === "/" ? AI_TEST_PREFIX : `${AI_TEST_PREFIX}${path}`;
    const headers = new Headers(request.headers);
    headers.set("x-ai-test-base", "root");
    const response = NextResponse.rewrite(url, { request: { headers } });
    response.headers.set("X-Robots-Tag", "noindex, noarchive, nosnippet");
    response.headers.set(PORTAL_HEADER, "1");
    return response;
  }

  if (testHost && isAiTestPath(path) && !isLocalOrPreviewHost(host)) {
    // Main domain par /ai-test → alag test domain.
    const target = new URL(`https://${testHost}`);
    target.pathname = path.slice(AI_TEST_PREFIX.length) || "/";
    target.search = request.nextUrl.search;
    return NextResponse.redirect(target, 307);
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
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
