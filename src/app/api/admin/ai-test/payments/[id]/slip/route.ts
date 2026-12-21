import { prisma } from "@/lib/prisma";
import { readAiTestObject } from "@/lib/ai-test/storage";
import { guardAiTestAdmin, jsonError, serverError } from "@/lib/ai-test/http";
import { SAFE_SLIP_MIMES } from "@/lib/file-sniff";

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
    // Sirf tasveer / PDF browser mein khulti hai; koi aur qisam (purani ghalat file) sirf download — kabhi script na chale.
    const mime = payment.slipMime && SAFE_SLIP_MIMES.has(payment.slipMime) ? payment.slipMime : "application/octet-stream";
    const image = mime.startsWith("image/");
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": mime,
        "Content-Disposition": `${mime === "application/octet-stream" ? "attachment" : "inline"}; filename="${encodeURIComponent(filename)}"`,
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
        ...(image ? { "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox" } : {}),
      },
    });
  } catch (error) {
    return serverError(error);
  }
}
