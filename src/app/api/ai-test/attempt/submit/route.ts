import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readMcqs, sanitizeEvents, sanitizeMcqAnswers, submitAttempt } from "@/lib/ai-test/attempts";
import { guardStudent, jsonError, readJson, studentServerError, str } from "@/lib/ai-test/http";
import { getServerDict } from "@/lib/ai-test/i18n-server";

export const preferredRegion = ["sin1"];

export async function POST(request: Request) {
  try {
    const { student, denied } = await guardStudent();
    if (denied) return denied;
    const body = await readJson(request);
    const attempt = await prisma.aiTestAttempt.findUnique({ where: { id: str(body.attemptId, 60) } });
    if (!attempt || attempt.studentId !== student.id) return jsonError((await getServerDict()).t.err.attemptNotFound, 404);
    if (attempt.status === "in_progress") {
      await submitAttempt(attempt.id, {
        mcqAnswers: sanitizeMcqAnswers(body.mcqAnswers, readMcqs(attempt.mcqs)),
        events: sanitizeEvents(body.events),
      });
    }
    // Score student ko nahi bheja jata.
    return NextResponse.json({ success: true });
  } catch (error) {
    return studentServerError(error);
  }
}
