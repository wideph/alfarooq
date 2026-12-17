// Halke parse helpers (koi dependency nahi — test script bhi import karta hai).

export function str(value: unknown, max = 2000): string {
  return String(value ?? "").trim().slice(0, max);
}

export function int(value: unknown, fallback: number, min: number, max: number): number {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}
