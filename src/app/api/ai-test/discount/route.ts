import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeDiscount, discountCodeProblem, normalizeDiscountCode } from "@/lib/ai-test/discount";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";
import { guardStudent, jsonError, readJson, studentServerError } from "@/lib/ai-test/http";
import { getServerDict } from "@/lib/ai-test/i18n-server";
import { clientIp, rateLimitWait, recordAttempt, releaseAttempt, retryMinutes } from "@/lib/rate-limit";

// Code andaze se dhoondne (brute force) ki hadd: ek student / IP se 30 minute mein 15 ghalat code.
const CODE_WINDOW_MS = 30 * 60 * 1000;

export const preferredRegion = ["sin1"];

// Code check (entry istemal nahi hoti — sirf payment jama karte waqt).
export async function POST(request: Request) {
  try {
    const { student, denied } = await guardStudent();
    if (denied) return denied;
    const { t } = await getServerDict();
    const body = await readJson(request);
    const code = normalizeDiscountCode(body.code);
    if (!code) return jsonError(t.err.codeEmpty);
    const keys = [`kq-code:student:${student.id}`, `kq-code:ip:${clientIp(request)}`];
    const wait = rateLimitWait(keys.map((key) => ({ key, limit: 15 })));
    if (wait) return NextResponse.json({ error: t.err.tooMany(retryMinutes(wait)) }, { status: 429, headers: { "Retry-After": String(wait) } });
    // Foran gino (await se pehle) — ek saath bheje gaye saikron code sab hadd ke andar na guzren. Sahih nikla to wapas.
    recordAttempt(keys, CODE_WINDOW_MS);

    const [row, settings] = await Promise.all([
      prisma.aiTestDiscountCode.findUnique({ where: { code } }),
      getResolvedAiTestSettings(),
    ]);
    const problem = discountCodeProblem(row, new Date());
    if (problem || !row) return jsonError(t.err[problem || "codeInvalid"]);
    releaseAttempt(keys);

    const { discountAmount, amountDue } = computeDiscount(settings.feeAmount, row.kind, row.value);
    return NextResponse.json({ code, feeAmount: settings.feeAmount, discountAmount, amountDue });
  } catch (error) {
    return studentServerError(error);
  }
}
