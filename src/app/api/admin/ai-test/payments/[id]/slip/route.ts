import { prisma } from "@/lib/prisma";
import { readAiTestObject } from "@/lib/ai-test/storage";
import { guardAiTestAdmin, jsonError, serverError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await guardAiTestAdmin("aiTest:read");
  if (denied) return denied;
  try {
    const { id } = await params;
    const payment = await prisma.aiTestPayment.findUnique({
      where: { id },
      select: { slipKey: true, slipMime: true, slipName: true },
    });
    if (!payment?.slipKey) return jsonError("Slip nahi mili", 404);
    const bytes = await readAiTestObject(payment.slipKey);
    if (!bytes) return jsonError("Slip ki file nahi mili", 404);
    const filename = (payment.slipName || "slip").replace(/["\\\r\n]/g, "_");
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": payment.slipMime || "application/octet-stream",
        "Content-Disposition": `inline; filename="${encodeURIComponent(filename)}"`,
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (error) {
    return serverError(error);
  }
}
