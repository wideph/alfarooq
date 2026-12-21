import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeDiscount, discountCodeProblem, normalizeDiscountCode } from "@/lib/ai-test/discount";
import { loadStudentDashboard } from "@/lib/ai-test/dashboard";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";
import { deleteAiTestObjects, putAiTestObject, safeFileBase } from "@/lib/ai-test/storage";
import { guardStudent, jsonError, studentServerError } from "@/lib/ai-test/http";
import { getServerDict } from "@/lib/ai-test/i18n-server";
import { alertKabiliqPayment } from "@/lib/admin-alerts";
import { sniffSlip } from "@/lib/file-sniff";
import { clientIp, rateLimitWait, recordAttempt, releaseAttempt, retryMinutes } from "@/lib/rate-limit";

export const preferredRegion = ["sin1"];
export const maxDuration = 60;

// Vercel function body limit 4.5 MB — client tasveer chhoti kar ke bhejta hai.
const SLIP_MAX_BYTES = 4 * 1024 * 1024;

// Discount code andaze se dhoondne ki hadd (api/ai-test/discount jaisi).
const CODE_WINDOW_MS = 30 * 60 * 1000;

const CODE_USED_UP = "discount-code-used-up";

export async function POST(request: Request) {
  let uploadedKey: string | null = null;
  const { t } = await getServerDict();
  try {
    const { student, denied } = await guardStudent();
    if (denied) return denied;

    const dashboard = await loadStudentDashboard(student);
    if (dashboard.state.stage !== "payment") {
      return jsonError(t.err.feeNotNeeded, 409);
    }

    const form = await request.formData();
    const code = normalizeDiscountCode(form.get("code"));
    const slip = form.get("slip");
    const settings = await getResolvedAiTestSettings();
    const now = new Date();

    let discountCodeId: string | null = null;
    let discountAmount = 0;
    let amountDue = settings.feeAmount;
    let maxUses = 0;
    if (code) {
      const keys = [`kq-code:student:${student.id}`, `kq-code:ip:${clientIp(request)}`];
      const wait = rateLimitWait(keys.map((key) => ({ key, limit: 15 })));
      if (wait) return NextResponse.json({ error: t.err.tooMany(retryMinutes(wait)) }, { status: 429, headers: { "Retry-After": String(wait) } });
      // Foran gino (await se pehle) — ek saath bheje gaye saikron code sab hadd ke andar na guzren. Sahih nikla to wapas.
      recordAttempt(keys, CODE_WINDOW_MS);
      const row = await prisma.aiTestDiscountCode.findUnique({ where: { code } });
      const problem = discountCodeProblem(row, now);
      if (problem || !row) return jsonError(t.err[problem || "codeInvalid"]);
      releaseAttempt(keys);
      ({ discountAmount, amountDue } = computeDiscount(settings.feeAmount, row.kind, row.value));
      discountCodeId = row.id;
      maxUses = row.maxUses;
    }

    let slipName: string | null = null;
    let slipMime: string | null = null;
    if (amountDue > 0) {
      if (!(slip instanceof File) || slip.size === 0) return jsonError(t.err.slipMissing);
      if (slip.size > SLIP_MAX_BYTES) return jsonError(t.err.slipTooBig);
      // Qisam file ke asal bytes se (naam / browser ka "type" nahi) — SVG / HTML jaisi file kabhi slip na bane.
      const bytes = Buffer.from(await slip.arrayBuffer());
      const type = sniffSlip(bytes);
      if (!type) return jsonError(t.err.slipType);
      const key = `ai-test/slips/${student.id}/${Date.now()}_${safeFileBase(slip.name)}${type.ext}`;
      uploadedKey = await putAiTestObject(key, bytes, type.mime);
      slipName = slip.name.slice(0, 120);
      slipMime = type.mime;
    }

    const autoApproved = amountDue === 0;
    const payment = await prisma.$transaction(async (tx) => {
      if (discountCodeId) {
        const used = await tx.aiTestDiscountCode.updateMany({
          where: { id: discountCodeId, isActive: true, usedCount: { lt: maxUses } },
          data: { usedCount: { increment: 1 } },
        });
        if (used.count !== 1) throw new Error(CODE_USED_UP);
      }
      const created = await tx.aiTestPayment.create({
        data: {
          studentId: student.id,
          feeAmount: settings.feeAmount,
          discountAmount,
          amountDue,
          discountCodeId,
          discountCode: code,
          slipKey: uploadedKey,
          slipName,
          slipMime,
          status: autoApproved ? "approved" : "pending",
          attemptsAllowed: settings.attemptsPerFee,
          reviewedAt: autoApproved ? now : null,
          reviewedBy: autoApproved ? `discount:${code}` : null,
        },
      });
      if (autoApproved) {
        await tx.aiTestStudent.update({ where: { id: student.id }, data: { testAllowed: true } });
      }
      return created;
    });

    // Admin ko notification (bell) — slip review ke liye. Kabhi fail nahi karta.
    if (!autoApproved) await alertKabiliqPayment(payment, student.name);

    return NextResponse.json({ success: true, autoApproved });
  } catch (error) {
    if (uploadedKey) await deleteAiTestObjects([uploadedKey]).catch(() => undefined);
    if (error instanceof Error && error.message === CODE_USED_UP) return jsonError(t.err.codeUsedUp);
    return studentServerError(error);
  }
}
