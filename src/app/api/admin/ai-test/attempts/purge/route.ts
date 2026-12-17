import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteAiTestObjects } from "@/lib/ai-test/storage";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];
export const maxDuration = 60;

const BATCH = 150;

// { before: "YYYY-MM-DD", dryRun } — is tareekh (PKT) se pehle ke tests ka record
// (sawal, jawab, natija, recording) delete. Student ka aakhri natija aur
// payments rehte hain. Bade record par client bar bar bulata hai (remaining).
export async function POST(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const before = str(body.before, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(before)) return jsonError("Tareekh chunein");
    const cutoff = new Date(`${before}T00:00:00+05:00`);
    if (Number.isNaN(cutoff.getTime())) return jsonError("Tareekh sahi nahi");
    const where = { createdAt: { lt: cutoff } };

    if (body.dryRun) {
      const [total, pendingReview, inProgress] = await Promise.all([
        prisma.aiTestAttempt.count({ where }),
        prisma.aiTestAttempt.count({ where: { ...where, status: "submitted" } }),
        prisma.aiTestAttempt.count({ where: { ...where, status: "in_progress" } }),
      ]);
      return NextResponse.json({ total, pendingReview, inProgress });
    }

    const batch = await prisma.aiTestAttempt.findMany({
      where,
      select: { id: true, chunks: { select: { storageKey: true } } },
      take: BATCH,
    });
    const keys = batch.flatMap((attempt) => attempt.chunks.map((chunk) => chunk.storageKey));
    await deleteAiTestObjects(keys);
    const deleted = await prisma.aiTestAttempt.deleteMany({ where: { id: { in: batch.map((item) => item.id) } } });
    const remaining = await prisma.aiTestAttempt.count({ where });
    return NextResponse.json({ deleted: deleted.count, remaining });
  } catch (error) {
    return serverError(error);
  }
}
