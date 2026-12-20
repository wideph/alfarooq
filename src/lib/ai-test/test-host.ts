// Kabiliq portal ka alag domain kaun sa hai — middleware ke liye (edge par chalta hai:
// yahan sirf fetch, koi database / Node module nahi).
//
// Admin panel se set domain /api/ai-test/host se aata hai (CDN cache). Isolate ki memory:
// 15s tak seedha; 15–60s purana ho to purana + peeche refresh; 60s se purana ho to pehle
// taaza lo.
//
// Thanda (cold) isolate — naye deploy ke baad, ya jis ilaqe se der tak koi na aaya ho —
// pehle sirf 2.5s intezar karta tha; jawab der se aaye to test domain par MAIN website
// dikh jati thi (Google ke crawler ko 2026-12-20 ko yahi mila). Ab:
//   1. Domain build ke waqt bhi yaad rakha jata hai (next.config.ts → KABILIQ_BAKED_HOST):
//      pehli hi request par sahi website, taaza jawab peeche se.
//   2. Koi jawab maloom hi na ho to zyada mohlat (8s) — ghalat website se chand second behtar.
//   3. Nakaami yaad nahi rakhi jati ("maloom nahi"): 2s baad phir poori koshish. Pehle ka
//      sahi jawab ho to wahi chalta rehta hai.

export const AI_TEST_HOST_PATH = "/api/ai-test/host";

const HOST_CACHE_MS = 15_000;
const HOST_MAX_STALE_MS = 60_000;
const HOST_FETCH_TIMEOUT_MS = 2_500;
const HOST_COLD_TIMEOUT_MS = 8_000;
const HOST_FAIL_RETRY_MS = 2_000;

// known: kam az kam ek dafa sahi jawab mila (ya build ke waqt ka domain).
type HostCache = { value: string; at: number; known: boolean };

export type TestHostResolver = (origin: string, waitUntil: (work: Promise<unknown>) => void) => Promise<string>;

// Har isolate ka apna resolver (apni yaad-dasht). bakedHost: build ke waqt ka domain ("" = nahi).
export function createTestHostResolver(bakedHost = ""): TestHostResolver {
  const baked = bakedHost.trim().toLowerCase();
  let cache: HostCache | null = baked
    ? // "Thora purana" — foran istemal, magar pehli request peeche se taaza jawab bhi mangwa le.
      { value: baked, at: Date.now() - HOST_CACHE_MS - 1, known: true }
    : null;
  let inflight: Promise<string> | null = null;

  async function fetchHost(origin: string, timeoutMs: number): Promise<string> {
    try {
      const response = await fetch(`${origin}${AI_TEST_HOST_PATH}`, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw new Error(`host ${response.status}`);
      const data = (await response.json()) as { testDomain?: string };
      const value = String(data.testDomain || "").toLowerCase();
      cache = { value, at: Date.now(), known: true };
      return value;
    } catch {
      // Pehle ka sahi jawab ho to wahi (waqt taaza: har request intezar na kare); warna "maloom nahi".
      cache = cache?.known ? { ...cache, at: Date.now() } : { value: "", at: Date.now(), known: false };
      return cache.value;
    }
  }

  return function resolveTestHost(origin, waitUntil) {
    const refresh = (timeoutMs: number) => {
      if (!inflight) {
        inflight = fetchHost(origin, timeoutMs).finally(() => {
          inflight = null;
        });
      }
      return inflight;
    };
    const current = cache;
    if (current?.known) {
      const age = Date.now() - current.at;
      if (age <= HOST_MAX_STALE_MS) {
        if (age > HOST_CACHE_MS) waitUntil(refresh(HOST_FETCH_TIMEOUT_MS));
        return Promise.resolve(current.value);
      }
      // Bahut purana: pehle taaza lo (nakaam ho to purana sahi jawab hi wapas aata hai).
      return refresh(HOST_FETCH_TIMEOUT_MS);
    }
    // Abhi tak koi jawab nahi: pichli koshish abhi abhi nakaam hui ho to is request ko na rokein.
    if (current && Date.now() - current.at <= HOST_FAIL_RETRY_MS) return Promise.resolve(current.value);
    return refresh(HOST_COLD_TIMEOUT_MS);
  };
}
