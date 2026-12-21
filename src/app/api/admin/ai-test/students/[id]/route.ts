import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { MIN_PASSWORD_LENGTH } from "@/lib/ai-test/session";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";
import { parseLevel } from "@/lib/ai-test/levels";
import { isLocale } from "@/lib/ai-test/i18n";
import { cleanName, isLatinName, isNativeName } from "@/lib/ai-test/names";
import { deleteAiTestObjects } from "@/lib/ai-test/storage";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";
import { alertLinks, resolveAdminAlerts } from "@/lib/admin-alerts";

export const preferredRegion = ["sin1"];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const { id } = await params;
    const body = await readJson(request);
    const student = await prisma.aiTestStudent.findUnique({ where: { id } });
    if (!student) return jsonError("Student nahi mila", 404);
    const action = str(body.action, 30);

    if (action === "password") {
      const password = String(body.newPassword ?? "");
      if (password.length < MIN_PASSWORD_LENGTH) return jsonError(`Password kam az kam ${MIN_PASSWORD_LENGTH} huroof`);
      await prisma.aiTestStudent.update({
        where: { id },
        data: { passwordHash: await bcrypt.hash(password, 10) },
      });
      return NextResponse.json({ success: true });
    }

    // Ek aur moqa: maujooda approved payment par +1, ya (koi payment na ho)
    // admin ki taraf se bina slip ijazat.
    if (action === "grantAttempt") {
      const settings = await getResolvedAiTestSettings();
      const latestApproved = await prisma.aiTestPayment.findFirst({
        where: { studentId: id, status: "approved" },
        orderBy: { createdAt: "desc" },
      });
      // Note: is student ki koi slip review mein ho to woh "Payments" mein hi rehti hai (ginti samait) — admin khud
      // approve / reject kare. Khud se reject nahi karte: ho sakta hai student ne waqai fees di ho.
      await prisma.$transaction(async (tx) => {
        if (latestApproved) {
          if (latestApproved.attemptsUsed >= latestApproved.attemptsAllowed) {
            await tx.aiTestPayment.update({
              where: { id: latestApproved.id },
              data: { attemptsAllowed: latestApproved.attemptsUsed + 1 },
            });
          }
        } else {
          await tx.aiTestPayment.create({
            data: {
              studentId: id,
              feeAmount: 0,
              amountDue: 0,
              discountCode: "MANUAL",
              status: "approved",
              attemptsAllowed: settings.attemptsPerFee,
              reviewedAt: new Date(),
              reviewedBy: session.email,
            },
          });
        }
        await tx.aiTestStudent.update({ where: { id }, data: { testAllowed: true, retakeBlocked: false } });
      });
      return NextResponse.json({ success: true });
    }

    const data: {
      testAllowed?: boolean;
      retakeBlocked?: boolean;
      isActive?: boolean;
      name?: string;
      fatherName?: string;
      nameNative?: string;
      fatherNameNative?: string;
      testLanguage?: string;
      level?: number;
    } = {};
    if (body.testAllowed !== undefined) data.testAllowed = Boolean(body.testAllowed);
    if (body.retakeBlocked !== undefined) data.retakeBlocked = Boolean(body.retakeBlocked);
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
    // Certificate ke naam: English huroof zaroori, Urdu / Arabic ikhtiyari.
    if (body.name !== undefined) {
      const name = cleanName(body.name);
      if (name.length < 2 || !isLatinName(name)) return jsonError("Naam English huroof (A–Z) mein sahi likhein");
      data.name = name;
    }
    if (body.fatherName !== undefined) {
      const fatherName = cleanName(body.fatherName);
      if (fatherName.length < 2 || !isLatinName(fatherName)) return jsonError("Walid ka naam English huroof (A–Z) mein sahi likhein");
      data.fatherName = fatherName;
    }
    if (body.nameNative !== undefined) {
      const nameNative = cleanName(body.nameNative);
      if (!isNativeName(nameNative)) return jsonError("Urdu / Arabic naam sirf Urdu / Arabic huroof mein");
      data.nameNative = nameNative;
    }
    if (body.fatherNameNative !== undefined) {
      const fatherNameNative = cleanName(body.fatherNameNative);
      if (!isNativeName(fatherNameNative)) return jsonError("Urdu / Arabic walid ka naam sirf Urdu / Arabic huroof mein");
      data.fatherNameNative = fatherNameNative;
    }
    if (body.testLanguage !== undefined) {
      if (!isLocale(body.testLanguage)) return jsonError("Test ki zaban: ur / en / ar");
      data.testLanguage = body.testLanguage;
    }
    if (body.level !== undefined) {
      const level = parseLevel(body.level);
      if (!level) return jsonError("Level 1 se 5 tak chunein");
      data.level = level;
    }
    const updated = await prisma.aiTestStudent.update({ where: { id }, data });
    return NextResponse.json({ student: { id: updated.id } });
  } catch (error) {
    return serverError(error);
  }
}

// Student + us ke payments / tests / files sab delete.
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const { id } = await params;
    const [payments, chunks, attempts] = await Promise.all([
      prisma.aiTestPayment.findMany({ where: { studentId: id }, select: { id: true, slipKey: true } }),
      prisma.aiTestRecordingChunk.findMany({ where: { attempt: { studentId: id } }, select: { storageKey: true } }),
      prisma.aiTestAttempt.findMany({ where: { studentId: id }, select: { id: true } }),
    ]);
    const keys = [
      ...payments.map((payment) => payment.slipKey).filter((key): key is string => Boolean(key)),
      ...chunks.map((chunk) => chunk.storageKey),
    ];
    await deleteAiTestObjects(keys);
    await prisma.aiTestStudent.deleteMany({ where: { id } });
    // Is student ki baqi notifications (slip / review) bhi band — number kam.
    await resolveAdminAlerts([
      ...payments.map((payment) => alertLinks.kabiliqPayment(payment.id)),
      ...attempts.map((attempt) => alertLinks.kabiliqReview(attempt.id)),
    ]);
    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error);
  }
}
