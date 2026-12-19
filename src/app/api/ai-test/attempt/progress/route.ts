import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readEvents, readMcqs, sanitizeEvents, sanitizeMcqAnswers } from "@/lib/ai-test/attempts";
import { guardStudent, int, jsonError, readJson, studentServerError, str } from "@/lib/ai-test/http";
import { getServerDict } from "@/lib/ai-test/i18n-server";

export const preferredRegion = ["sin1"];

// Har "agla sawal" par qadam + MCQ jawab + recording ka waqt (resume / review ke liye).
export async function POST(request: Request) {
  try {
    const { student, denied } = await guardStudent();
    if (denied) return denied;
    const body = await readJson(request);
    const attempt = await prisma.aiTestAttempt.findUnique({ where: { id: str(body.attemptId, 60) } });
    if (!attempt || attempt.studentId !== student.id) return jsonError((await getServerDict()).t.err.attemptNotFound, 404);
    if (attempt.status !== "in_progress") return jsonError((await getServerDict()).t.err.alreadySubmitted, 409);

    const mcqs = readMcqs(attempt.mcqs);
    const step = int(body.step, attempt.step, 0, 100);
    const events = sanitizeEvents(body.events);
    await prisma.aiTestAttempt.update({
      where: { id: attempt.id },
      data: {
        step: Math.max(attempt.step, step),
        ...(body.mcqAnswers !== undefined ? { mcqAnswers: sanitizeMcqAnswers(body.mcqAnswers, mcqs) } : {}),
        ...(events.length > 0 ? { events: [...readEvents(attempt.events), ...events].slice(-300) } : {}),
      },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return studentServerError(error);
  }
}
