import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { putAiTestObject } from "@/lib/ai-test/storage";
import { LATE_CHUNK_MS } from "@/lib/ai-test/state";
import { guardStudent, jsonError, studentServerError } from "@/lib/ai-test/http";
import { getServerDict } from "@/lib/ai-test/i18n-server";

export const preferredRegion = ["sin1"];
export const maxDuration = 30;

// Recording ka ek tukda (~10 second). Har tukda Vercel ki 4.5 MB limit se chhota.
const CHUNK_MAX_BYTES = 4 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const { student, denied } = await guardStudent();
    if (denied) return denied;
    const url = new URL(request.url);
    const attemptId = (url.searchParams.get("attemptId") || "").slice(0, 60);
    const segment = Number(url.searchParams.get("seg"));
    const seq = Number(url.searchParams.get("seq"));
    if (!Number.isInteger(segment) || segment < 0 || segment > 200) return jsonError("غلط segment");
    if (!Number.isInteger(seq) || seq < 0 || seq > 5000) return jsonError("غلط seq");

    const attempt = await prisma.aiTestAttempt.findUnique({
      where: { id: attemptId },
      select: { id: true, studentId: true, status: true, submittedAt: true, segmentCount: true },
    });
    if (!attempt || attempt.studentId !== student.id) return jsonError((await getServerDict()).t.err.attemptNotFound, 404);
    const lateOk =
      attempt.status === "submitted" &&
      attempt.submittedAt &&
      Date.now() - attempt.submittedAt.getTime() < LATE_CHUNK_MS;
    if (attempt.status !== "in_progress" && !lateOk) return jsonError((await getServerDict()).t.err.recordingClosed, 409);
    if (segment >= attempt.segmentCount) return jsonError("غلط segment");

    const contentType = (request.headers.get("content-type") || "video/webm").split(";")[0].trim().toLowerCase();
    const mimeType = contentType.startsWith("video/") || contentType.startsWith("audio/") ? contentType : "video/webm";
    const body = Buffer.from(await request.arrayBuffer());
    if (body.length === 0) return NextResponse.json({ success: true, skipped: true });
    if (body.length > CHUNK_MAX_BYTES) return jsonError((await getServerDict()).t.err.chunkTooBig, 413);

    const ext = mimeType.includes("mp4") ? "mp4" : "webm";
    const key = `ai-test/rec/${attempt.id}/s${String(segment).padStart(3, "0")}-${String(seq).padStart(5, "0")}.${ext}`;
    const storageKey = await putAiTestObject(key, body, mimeType);

    await prisma.$transaction([
      prisma.aiTestRecordingChunk.upsert({
        where: { attemptId_segment_seq: { attemptId: attempt.id, segment, seq } },
        create: { attemptId: attempt.id, segment, seq, storageKey, size: body.length, mimeType },
        update: { storageKey, size: body.length, mimeType },
      }),
      prisma.aiTestAttempt.update({
        where: { id: attempt.id },
        data: { recordingBytes: { increment: body.length } },
      }),
    ]);
    return NextResponse.json({ success: true });
  } catch (error) {
    return studentServerError(error);
  }
}
