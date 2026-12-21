// Ghalat koshishon ki hadd (brute force se bachao): login, register, discount code.
// Memory mein (har server instance ki apni ginti) — database ke baghair, is liye har request tez. Vercel ek hi
// instance bar bar istemal karta hai, to ek IP / email se lagataar hamle yahin ruk jate hain; bcrypt ki dheemi
// jaanch (har koshish ~100 ms) bhi saath. Ginti sirf ghalat koshishon ki (sahih login se saaf).

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 20_000;

// Purani (khatam) khirkiyan hatao; phir bhi bhara ho to sab se purani aadhi chabiyan (Map ki tarteeb = daakhle ki
// tarteeb) — sab saaf nahi, warna hamla-awar ki ginti bhi zero ho jati.
function prune(now: number) {
  for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
  if (buckets.size < MAX_KEYS) return;
  let extra = buckets.size - MAX_KEYS / 2;
  for (const key of buckets.keys()) {
    if (extra-- <= 0) break;
    buckets.delete(key);
  }
}

// Visitor ka IP (Vercel khud "x-real-ip" / "x-forwarded-for" likhta hai — visitor badal nahi sakta).
export function clientIp(request: Request): string {
  const headers = request.headers;
  const ip = headers.get("x-real-ip") || headers.get("x-forwarded-for")?.split(",")[0] || "";
  return ip.trim().slice(0, 64) || "unknown";
}

// Kitne second baad dobara (0 = abhi ijazat). `limit` se zyada ghalat koshishen → ruk jao.
export function rateLimitWait(keys: Array<{ key: string; limit: number }>, now = Date.now()): number {
  let wait = 0;
  for (const { key, limit } of keys) {
    const bucket = buckets.get(key);
    if (bucket && bucket.resetAt > now && bucket.count >= limit) wait = Math.max(wait, Math.ceil((bucket.resetAt - now) / 1000));
  }
  return wait;
}

// Ek koshish gino (jaanch ke foran baad, kisi await se pehle — sahih nikle to releaseAttempt / clearAttempts).
// Khirki (window) pehli koshish se shuru.
export function recordAttempt(keys: string[], windowMs: number, now = Date.now()) {
  if (buckets.size >= MAX_KEYS) prune(now);
  for (const key of keys) {
    const bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) buckets.set(key, { count: 1, resetAt: now + windowMs });
    else bucket.count += 1;
  }
}

export function clearAttempts(keys: string[]) {
  for (const key of keys) buckets.delete(key);
}

// Pehle se gini hui koshish wapas (kaamyab nikli). Ginti jaanch ke foran baad (await se pehle) hoti hai, taa ke ek
// saath bheji gayi saikron requests sab hadd ke andar na guzar jayen; sahih nikle to yahan se wapas.
export function releaseAttempt(keys: string[]) {
  for (const key of keys) {
    const bucket = buckets.get(key);
    if (!bucket) continue;
    if (bucket.count <= 1) buckets.delete(key);
    else bucket.count -= 1;
  }
}

export function retryMinutes(seconds: number): number {
  return Math.max(1, Math.ceil(seconds / 60));
}
