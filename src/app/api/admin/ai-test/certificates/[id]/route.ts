import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { refreshCertificate } from "@/lib/ai-test/certificates";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];

// Certificate par admin ke kaam — number kabhi nahi badalta, record kabhi delete
// nahi hota (verify karne wale ko "revoked" nazar aata hai):
//   revoke  → radd (wajah ke sath)
//   restore → wapas valid (sirf jab us test ka natija Pass ho)
//   refresh → student ka naya naam / diploma / technology certificate par
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const { id } = await params;
    const body = await readJson(request);
    const action = str(body.action, 20);
    const row = await prisma.aiTestCertificate.findUnique({
      where: { id },
      include: { attempt: { select: { status: true } } },
    });
    if (!row) return jsonError("Certificate nahi mila", 404);

    if (action === "revoke") {
      const reason = str(body.reason, 300);
      if (!reason) return jsonError("Radd karne ki wajah likhein");
      await prisma.aiTestCertificate.update({
        where: { id },
        data: { status: "revoked", revokedAt: new Date(), revokeReason: reason },
      });
    } else if (action === "restore") {
      if (row.attempt && row.attempt.status !== "passed") {
        return jsonError("Is test ka natija Pass nahi — pehle Review tab mein Pass karein");
      }
      await prisma.aiTestCertificate.update({
        where: { id },
        data: { status: "valid", revokedAt: null, revokeReason: "" },
      });
    } else if (action === "refresh") {
      if (!row.studentId) return jsonError("Student ka record delete ho chuka — details taaza nahi ho saktin");
      await refreshCertificate(id);
    } else {
      return jsonError("Ghalat amal");
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error);
  }
}
