import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeDiscount, discountCodeProblem, normalizeDiscountCode } from "@/lib/ai-test/discount";
import { loadStudentDashboard } from "@/lib/ai-test/dashboard";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";
import { deleteAiTestObjects, putAiTestObject, safeFileBase } from "@/lib/ai-test/storage";
import { guardStudent, jsonError, serverError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];
export const maxDuration = 60;

// Vercel function body limit 4.5 MB — client tasveer chhoti kar ke bhejta hai.
const SLIP_MAX_BYTES = 4 * 1024 * 1024;

function slipType(file: File): { ext: string; mime: string } | null {
  const mime = (file.type || "").toLowerCase();
  const name = file.name.toLowerCase();
  if (mime === "application/pdf" || name.endsWith(".pdf")) return { ext: ".pdf", mime: "application/pdf" };
  if (mime === "image/png" || name.endsWith(".png")) return { ext: ".png", mime: "image/png" };
  if (mime === "image/webp" || name.endsWith(".webp")) return { ext: ".webp", mime: "image/webp" };
  if (mime.startsWith("image/") || /\.(jpe?g|heic|heif)$/.test(name)) {
    return { ext: ".jpg", mime: mime.startsWith("image/") ? mime : "image/jpeg" };
  }
  return null;
}

export async function POST(request: Request) {
  let uploadedKey: string | null = null;
  try {
    const { student, denied } = await guardStudent();
    if (denied) return denied;

    const dashboard = await loadStudentDashboard(student);
    if (dashboard.state.stage !== "payment") {
      return jsonError("اس وقت فیس جمع کروانے کی ضرورت نہیں — صفحہ دوبارہ کھولیں۔", 409);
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
      const row = await prisma.aiTestDiscountCode.findUnique({ where: { code } });
      const problem = discountCodeProblem(row, now);
      if (problem || !row) return jsonError(problem || "یہ ڈسکاؤنٹ کوڈ درست نہیں ہے۔");
      ({ discountAmount, amountDue } = computeDiscount(settings.feeAmount, row.kind, row.value));
      discountCodeId = row.id;
      maxUses = row.maxUses;
    }

    let slipName: string | null = null;
    let slipMime: string | null = null;
    if (amountDue > 0) {
      if (!(slip instanceof File) || slip.size === 0) return jsonError("ادائیگی کی سلپ اپ لوڈ کریں۔");
      if (slip.size > SLIP_MAX_BYTES) return jsonError("سلپ کی فائل 4 MB سے بڑی نہیں ہونی چاہیے۔");
      const type = slipType(slip);
      if (!type) return jsonError("سلپ صرف تصویر یا PDF ہو سکتی ہے۔");
      const key = `ai-test/slips/${student.id}/${Date.now()}_${safeFileBase(slip.name)}${type.ext}`;
      uploadedKey = await putAiTestObject(key, Buffer.from(await slip.arrayBuffer()), type.mime);
      slipName = slip.name.slice(0, 120);
      slipMime = type.mime;
    }

    const autoApproved = amountDue === 0;
    await prisma.$transaction(async (tx) => {
      if (discountCodeId) {
        const used = await tx.aiTestDiscountCode.updateMany({
          where: { id: discountCodeId, isActive: true, usedCount: { lt: maxUses } },
          data: { usedCount: { increment: 1 } },
        });
        if (used.count !== 1) throw new Error("اس ڈسکاؤنٹ کوڈ کی تمام انٹریاں استعمال ہو چکی ہیں۔");
      }
      await tx.aiTestPayment.create({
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
    });

    return NextResponse.json({ success: true, autoApproved });
  } catch (error) {
    if (uploadedKey) await deleteAiTestObjects([uploadedKey]).catch(() => undefined);
    if (error instanceof Error && error.message.includes("ڈسکاؤنٹ")) return jsonError(error.message);
    return serverError(error);
  }
}
