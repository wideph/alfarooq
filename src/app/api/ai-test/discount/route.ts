import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeDiscount, discountCodeProblem, normalizeDiscountCode } from "@/lib/ai-test/discount";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";
import { guardStudent, jsonError, readJson, studentServerError } from "@/lib/ai-test/http";
import { getServerDict } from "@/lib/ai-test/i18n-server";

export const preferredRegion = ["sin1"];

// Code check (entry istemal nahi hoti — sirf payment jama karte waqt).
export async function POST(request: Request) {
  try {
    const { denied } = await guardStudent();
    if (denied) return denied;
    const { t } = await getServerDict();
    const body = await readJson(request);
    const code = normalizeDiscountCode(body.code);
    if (!code) return jsonError(t.err.codeEmpty);

    const [row, settings] = await Promise.all([
      prisma.aiTestDiscountCode.findUnique({ where: { code } }),
      getResolvedAiTestSettings(),
    ]);
    const problem = discountCodeProblem(row, new Date());
    if (problem || !row) return jsonError(t.err[problem || "codeInvalid"]);

    const { discountAmount, amountDue } = computeDiscount(settings.feeAmount, row.kind, row.value);
    return NextResponse.json({ code, feeAmount: settings.feeAmount, discountAmount, amountDue });
  } catch (error) {
    return studentServerError(error);
  }
}
