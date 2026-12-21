import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";
import { alertLinks, resolveAdminAlerts } from "@/lib/admin-alerts";

export const preferredRegion = ["sin1"];

// { action: "approve" } → student ko "Click to Test"; { action: "reject", note }
// → wajah student ko nazar aati hai, discount code ki entry wapas.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const { id } = await params;
    const body = await readJson(request);
    const action = str(body.action, 20);
    const payment = await prisma.aiTestPayment.findUnique({ where: { id } });
    if (!payment) return jsonError("Payment nahi mili", 404);

    if (action === "approve") {
      if (payment.status === "approved") return NextResponse.json({ success: true });
      await prisma.$transaction(async (tx) => {
        await tx.aiTestPayment.update({
          where: { id },
          data: { status: "approved", adminNote: "", reviewedAt: new Date(), reviewedBy: session.email },
        });
        // Pehle reject ho chuki thi to code ki entry dobara istemal.
        if (payment.status === "rejected" && payment.discountCodeId) {
          await tx.aiTestDiscountCode.updateMany({
            where: { id: payment.discountCodeId },
            data: { usedCount: { increment: 1 } },
          });
        }
        await tx.aiTestStudent.update({ where: { id: payment.studentId }, data: { testAllowed: true } });
      });
      await resolveAdminAlerts([alertLinks.kabiliqPayment(id)]);
      return NextResponse.json({ success: true });
    }

    if (action === "reject") {
      if (payment.status !== "pending") return jsonError("Sirf pending payment reject ho sakti hai");
      if (payment.attemptsUsed > 0) return jsonError("Is payment par test ho chuka hai");
      await prisma.$transaction(async (tx) => {
        await tx.aiTestPayment.update({
          where: { id },
          data: {
            status: "rejected",
            adminNote: str(body.note, 1000),
            reviewedAt: new Date(),
            reviewedBy: session.email,
          },
        });
        if (payment.discountCodeId) {
          await tx.aiTestDiscountCode.updateMany({
            where: { id: payment.discountCodeId, usedCount: { gt: 0 } },
            data: { usedCount: { decrement: 1 } },
          });
        }
      });
      await resolveAdminAlerts([alertLinks.kabiliqPayment(id)]);
      return NextResponse.json({ success: true });
    }

    return jsonError("Ghalat action");
  } catch (error) {
    return serverError(error);
  }
}
