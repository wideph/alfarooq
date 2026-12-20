import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { finalizeStaleAttempts } from "@/lib/ai-test/attempts";
import { deleteAiTestObjects } from "@/lib/ai-test/storage";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];
export const maxDuration = 60;

const BATCH = 100;

// Jin tests mein abhi kuch delete hona baqi hai: recording ke tukde, ya sawal / jawab.
// (Saaf ho chuke test ke sawal "[]" hote hain — schema mein alag nishan ki zaroorat nahi.)
const HAS_QUESTIONS: Prisma.AiTestAttemptWhereInput[] = [
  { NOT: { shortQuestions: { equals: [] } } },
  { NOT: { mcqs: { equals: [] } } },
];

function purgeWhere(cutoff: Date): Prisma.AiTestAttemptWhereInput {
  return {
    createdAt: { lt: cutoff },
    // Jari test nahi chhere jate (3 ghante baad khud "jama" ho jate hain).
    status: { not: "in_progress" },
    OR: [{ chunks: { some: {} } }, ...HAS_QUESTIONS],
  };
}

// { before: "YYYY-MM-DD", dryRun } — is tareekh (PKT) se pehle ke tests ki SIRF recording aur
// sawal / jawab delete hote hain (owner ka faisla, 2026-12-20). Test ka khulasa (student, level,
// tareekh, score, natija, fail ki wajah), students, payments aur certificates sab mehfooz
// rehte hain. Bade record par client bar bar bulata hai (remaining).
export async function POST(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const before = str(body.before, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(before)) return jsonError("Tareekh chunein");
    const cutoff = new Date(`${before}T00:00:00+05:00`);
    if (Number.isNaN(cutoff.getTime())) return jsonError("Tareekh sahi nahi");
    await finalizeStaleAttempts();
    const where = purgeWhere(cutoff);

    if (body.dryRun) {
      const [total, pendingReview] = await Promise.all([
        prisma.aiTestAttempt.count({ where }),
        prisma.aiTestAttempt.count({ where: { ...where, status: "submitted" } }),
      ]);
      return NextResponse.json({ total, pendingReview });
    }

    const batch = await prisma.aiTestAttempt.findMany({
      where,
      select: { id: true, chunks: { select: { id: true, storageKey: true } } },
      orderBy: { createdAt: "asc" },
      take: BATCH,
    });
    const ids = batch.map((item) => item.id);
    const changed = new Set<string>();

    // 1) Recording: files + rows (jo file delete na ho saki us ki row rehti hai — agli dafa phir koshish).
    const chunks = batch.flatMap((attempt) => attempt.chunks.map((chunk) => ({ ...chunk, attemptId: attempt.id })));
    const failedKeys = new Set(await deleteAiTestObjects(chunks.map((chunk) => chunk.storageKey)));
    const removed = chunks.filter((chunk) => !failedKeys.has(chunk.storageKey));
    if (removed.length > 0) {
      await prisma.aiTestRecordingChunk.deleteMany({ where: { id: { in: removed.map((chunk) => chunk.id) } } });
      removed.forEach((chunk) => changed.add(chunk.attemptId));
    }
    const stillHasChunks = new Set(chunks.filter((chunk) => failedKeys.has(chunk.storageKey)).map((chunk) => chunk.attemptId));

    // 2) Sawal / jawab (aur recording ke waqt ke nishan). Score, natija aur tareekhein wahi rehti hain.
    const withQuestions = await prisma.aiTestAttempt.findMany({
      where: { id: { in: ids }, OR: HAS_QUESTIONS },
      select: { id: true },
    });
    if (withQuestions.length > 0) {
      await prisma.aiTestAttempt.updateMany({
        where: { id: { in: withQuestions.map((item) => item.id) } },
        data: { shortQuestions: [], mcqs: [], mcqAnswers: Prisma.DbNull, events: Prisma.DbNull },
      });
      withQuestions.forEach((item) => changed.add(item.id));
    }
    const recordingGone = ids.filter((id) => !stillHasChunks.has(id));
    if (recordingGone.length > 0) {
      await prisma.aiTestAttempt.updateMany({ where: { id: { in: recordingGone } }, data: { recordingDeleted: true } });
    }

    const remaining = await prisma.aiTestAttempt.count({ where });
    return NextResponse.json({ deleted: changed.size, remaining });
  } catch (error) {
    return serverError(error);
  }
}
