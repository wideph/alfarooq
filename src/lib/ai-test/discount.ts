import type { AiTestDiscountCode } from "@prisma/client";
import { int, str } from "@/lib/ai-test/parse";

export function normalizeDiscountCode(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
}

export type DiscountKind = "percent" | "amount";

// Fees par discount (percent 1–100 ya raqam). amountDue kabhi manfi nahi.
export function computeDiscount(fee: number, kind: string, value: number) {
  const safeFee = Math.max(0, Math.round(fee));
  let discount = 0;
  if (kind === "amount") discount = Math.round(value);
  else discount = Math.round((safeFee * Math.min(100, Math.max(0, value))) / 100);
  discount = Math.min(safeFee, Math.max(0, discount));
  return { discountAmount: discount, amountDue: safeFee - discount };
}

export type DiscountProblem = "codeInvalid" | "codeExpired" | "codeUsedUp";

// Code istemal ho sakta hai? Na ho to wajah ki key (dictionary "err" mein teeno zabanon ka text).
export function discountCodeProblem(
  code: Pick<AiTestDiscountCode, "isActive" | "expiresAt" | "usedCount" | "maxUses"> | null,
  now: Date
): DiscountProblem | null {
  if (!code || !code.isActive) return "codeInvalid";
  if (code.expiresAt && code.expiresAt.getTime() < now.getTime()) return "codeExpired";
  if (code.usedCount >= code.maxUses) return "codeUsedUp";
  return null;
}

// Admin form → code ka data (create / edit).
export function parseCodeBody(body: Record<string, unknown>) {
  const kind = body.kind === "amount" ? "amount" : "percent";
  const value = int(body.value, 0, 0, kind === "percent" ? 100 : 10_000_000);
  const maxUses = int(body.maxUses, 1, 1, 100_000);
  const expiresRaw = str(body.expiresAt, 40);
  const expiresAt = expiresRaw ? new Date(`${expiresRaw.slice(0, 10)}T23:59:59+05:00`) : null;
  if (expiresAt && Number.isNaN(expiresAt.getTime())) return { error: "Expiry date sahi nahi" } as const;
  if (value <= 0) return { error: "Discount 0 se zyada hona chahiye" } as const;
  return {
    data: { kind, value, maxUses, expiresAt, note: str(body.note, 300), isActive: body.isActive !== false },
  } as const;
}
