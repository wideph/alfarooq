import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteAttemptRecording } from "@/lib/ai-test/attempts";
import { issueCertificateForAttempt, revokeCertificateForAttempt } from "@/lib/ai-test/certificates";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";
import { alertLinks, resolveAdminAlerts } from "@/lib/admin-alerts";

export const preferredRegion = ["sin1"];
export const maxDuration = 60;

// Pass / Fail (+ wajah, student ko nazar aati hai). Pass par Kabiliq certificate
// khud jari (Fail par revoke). Natija ke baad recording khud delete — database /
// storage par ghair zaroori bojh na rahe.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const { id } = await params;
    const body = await readJson(request);
    const result = str(body.result, 10);
    if (result !== "passed" && result !== "failed") return jsonError("Pass ya Fail chunein");
    const failReason = result === "failed" ? str(body.failReason, 1000) : "";
    // Pass (= certificate) sirf tab jab examiner ne recording mein shanakhti card dekh liya ho.
    if (result === "passed" && body.idChecked !== true) {
      return jsonError("Pass se pehle tasdeeq karein ke recording mein asal shanakhti card dekha aur naam milta hai");
    }

    const attempt = await prisma.aiTestAttempt.findUnique({ where: { id } });
    if (!attempt) return jsonError("Test nahi mila", 404);
    if (attempt.status === "in_progress") return jsonError("Test abhi jari hai — jama hone ke baad natija dein");

    const latest = await prisma.aiTestAttempt.findFirst({
      where: { studentId: attempt.studentId },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    const now = new Date();
    await prisma.$transaction([
      prisma.aiTestAttempt.update({
        where: { id },
        data: { status: result, failReason, decidedAt: now, decidedBy: session.email },
      }),
      prisma.aiTestStudent.update({
        where: { id: attempt.studentId },
        data: {
          ...(latest?.id === id ? { resultStatus: result, resultReason: failReason, resultAt: now } : {}),
          ...(body.blockRetake !== undefined ? { retakeBlocked: Boolean(body.blockRetake) } : {}),
        },
      }),
    ]);

    // Certificate: natija save ho chuka — yahan masla ho to admin Certificates tab se dobara jari kar sakta hai.
    let certificate: string | null = null;
    let certificateError = "";
    try {
      if (result === "passed") certificate = (await issueCertificateForAttempt(id))?.code ?? null;
      else await revokeCertificateForAttempt(id);
    } catch (error) {
      console.error("[kabiliq-test] certificate", error);
      certificateError = "Certificate jari nahi ho saka — Certificates tab se dobara koshish karein";
    }

    // Review mukammal → is test ki notification sab admins ke liye band (number kam).
    await resolveAdminAlerts([alertLinks.kabiliqReview(id)]);
    const recording = await deleteAttemptRecording(id);
    return NextResponse.json({ success: true, recording, certificate, certificateError });
  } catch (error) {
    return serverError(error);
  }
}
