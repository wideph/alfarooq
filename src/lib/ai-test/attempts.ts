import type { AiTestAttempt, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { deleteAiTestObjects } from "@/lib/ai-test/storage";
import { ATTEMPT_MAX_MS, scoreMcqs } from "@/lib/ai-test/state";
import type { McqQuestion, ShortQuestion } from "@/lib/ai-test/questions";
import { alertKabiliqReview } from "@/lib/admin-alerts";
import { parseLocale, type Locale } from "@/lib/ai-test/i18n";
import { paperHasLanguage } from "@/lib/ai-test/question-translate";

export type AttemptEvent = { seg: number; t: number; type: string; index: number };

export function readShortQuestions(value: Prisma.JsonValue): ShortQuestion[] {
  return Array.isArray(value) ? (value as unknown as ShortQuestion[]) : [];
}

export function readMcqs(value: Prisma.JsonValue): McqQuestion[] {
  return Array.isArray(value) ? (value as unknown as McqQuestion[]) : [];
}

export function readMcqAnswers(value: Prisma.JsonValue | null, count: number): Array<number | null> {
  const list = Array.isArray(value) ? value : [];
  return Array.from({ length: count }, (_, index) => {
    const answer = list[index];
    return typeof answer === "number" && Number.isInteger(answer) ? answer : null;
  });
}

export function readEvents(value: Prisma.JsonValue | null): AttemptEvent[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const row = item as Partial<AttemptEvent> | null;
    if (!row || typeof row !== "object") return [];
    const seg = Number(row.seg);
    const t = Number(row.t);
    const index = Number(row.index);
    if (!Number.isFinite(seg) || !Number.isFinite(t) || !Number.isFinite(index)) return [];
    return [{ seg, t, index, type: String(row.type || "").slice(0, 20) }];
  });
}

// Client se aaye MCQ jawab saaf (range ke andar ya null).
export function sanitizeMcqAnswers(value: unknown, mcqs: McqQuestion[]): Array<number | null> {
  const list = Array.isArray(value) ? value : [];
  return mcqs.map((mcq, index) => {
    const answer = Number(list[index]);
    return Number.isInteger(answer) && answer >= 0 && answer < mcq.options.length ? answer : null;
  });
}

export function sanitizeEvents(value: unknown): AttemptEvent[] {
  return readEvents((Array.isArray(value) ? value : []) as Prisma.JsonValue).slice(0, 200);
}

// Student ko sawal — sahih jawab / expected answer KABHI nahi. `display`: student ki chuni hui zaban — us ka
// tarjuma (test ke dauran zaban badli ho) mojood ho to wahi, warna asal zaban.
export function studentAttemptView(attempt: AiTestAttempt, display?: Locale) {
  const shortQuestions = readShortQuestions(attempt.shortQuestions);
  const mcqs = readMcqs(attempt.mcqs);
  const original = parseLocale(attempt.language);
  const language = display && paperHasLanguage(original, shortQuestions, mcqs, display) ? display : original;
  const translated = language !== original;
  return {
    id: attempt.id,
    status: attempt.status,
    step: attempt.step,
    startedAt: attempt.startedAt.toISOString(),
    levelName: attempt.levelName,
    // Sawal is waqt kis zaban mein dikh rahe hain.
    language,
    shortQuestions: shortQuestions.map((item) => ({ question: (translated && item.tr?.[language]) || item.question })),
    mcqs: mcqs.map((item) => {
      const tr = translated ? item.tr?.[language] : undefined;
      return tr ? { question: tr.question, options: tr.options } : { question: item.question, options: item.options };
    }),
    mcqAnswers: readMcqAnswers(attempt.mcqAnswers, mcqs.length),
  };
}

export type StudentAttemptView = ReturnType<typeof studentAttemptView>;

// Attempt jama: score + student "pending". Pehle se jama ho to kuch nahi.
export async function submitAttempt(
  attemptId: string,
  data: { mcqAnswers?: Array<number | null>; events?: AttemptEvent[]; incomplete?: boolean }
) {
  let studentName = "";
  const result = await prisma.$transaction(async (tx) => {
    const attempt = await tx.aiTestAttempt.findUnique({ where: { id: attemptId } });
    if (!attempt || attempt.status !== "in_progress") return attempt;
    const mcqs = readMcqs(attempt.mcqs);
    const answers = data.mcqAnswers ?? readMcqAnswers(attempt.mcqAnswers, mcqs.length);
    const events = data.events ? [...readEvents(attempt.events), ...data.events].slice(-300) : undefined;
    const updated = await tx.aiTestAttempt.update({
      where: { id: attemptId },
      data: {
        status: "submitted",
        submittedAt: new Date(),
        mcqAnswers: answers,
        mcqScore: scoreMcqs(mcqs, answers),
        mcqTotal: mcqs.length,
        incomplete: Boolean(data.incomplete) || answers.some((answer) => answer === null),
        ...(events ? { events } : {}),
      },
    });
    const student = await tx.aiTestStudent.update({
      where: { id: attempt.studentId },
      data: { resultStatus: "pending", resultReason: "", resultAt: null },
      select: { name: true },
    });
    studentName = student.name;
    return updated;
  });
  // Abhi jama hua (pehle se jama nahi tha) → admin ko notification: review ke liye. Kabhi fail nahi karta.
  if (studentName && result) await alertKabiliqReview(result, studentName);
  return result;
}

// 3 ghante se purane adhoore tests khud jama (adhoora) — student "review" mein.
export async function finalizeStaleAttempts(studentId?: string) {
  const cutoff = new Date(Date.now() - ATTEMPT_MAX_MS);
  const stale = await prisma.aiTestAttempt.findMany({
    where: { status: "in_progress", startedAt: { lt: cutoff }, ...(studentId ? { studentId } : {}) },
    select: { id: true },
    take: 50,
  });
  for (const attempt of stale) {
    await submitAttempt(attempt.id, { incomplete: true });
  }
  return stale.length;
}

// Recording ki files + rows delete. Jo file delete na ho saki us ki row rehti hai.
export async function deleteAttemptRecording(attemptId: string) {
  const chunks = await prisma.aiTestRecordingChunk.findMany({
    where: { attemptId },
    select: { id: true, storageKey: true },
  });
  const failedKeys = new Set(await deleteAiTestObjects(chunks.map((chunk) => chunk.storageKey)));
  const deletedIds = chunks.filter((chunk) => !failedKeys.has(chunk.storageKey)).map((chunk) => chunk.id);
  if (deletedIds.length > 0) {
    await prisma.aiTestRecordingChunk.deleteMany({ where: { id: { in: deletedIds } } });
  }
  const remaining = chunks.length - deletedIds.length;
  await prisma.aiTestAttempt.update({
    where: { id: attemptId },
    data: { recordingDeleted: remaining === 0 },
  });
  return { deleted: deletedIds.length, failed: remaining };
}
