// JWT ka secret — admin aur student dono ke liye. Vercel (production) par JWT_SECRET na ho to koi bhi
// "fallback" secret se admin token bana sakta tha, is liye wahan secret ke baghair session banta / khulta hi nahi
// (fail closed). Local / test mein sirf development ka secret.
const cache = new Map<string, Uint8Array>();

export function jwtSecretBytes(suffix = ""): Uint8Array {
  const hit = cache.get(suffix);
  if (hit) return hit;
  const raw = process.env.JWT_SECRET;
  if (!raw && process.env.NODE_ENV === "production" && process.env.VERCEL) {
    throw new Error("JWT_SECRET set nahi hai — session band");
  }
  const bytes = new TextEncoder().encode(`${raw || "dev-only-secret-key"}${suffix}`);
  cache.set(suffix, bytes);
  return bytes;
}

// Sirf HS256 — doosra koi algorithm qabool nahi.
export const JWT_ALGORITHMS = ["HS256"];
