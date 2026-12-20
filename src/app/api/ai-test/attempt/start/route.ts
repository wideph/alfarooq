import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loadStudentDashboard } from "@/lib/ai-test/dashboard";
import { studentAttemptView } from "@/lib/ai-test/attempts";
import { MAX_AVOID_QUESTIONS, generateTestQuestions, questionTexts, reviewSummary } from "@/lib/ai-test/questions";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";
import { getLevel } from "@/lib/ai-test/levels";
import { guardStudent, jsonError, studentServerError } from "@/lib/ai-test/http";
import { getServerDict } from "@/lib/ai-test/i18n-server";
import { parseLocale } from "@/lib/ai-test/i18n";
import { TEST_LANGUAGE_TO_QUESTION } from "@/lib/ai-test/texts";

export const preferredRegion = ["sin1"];
// Sawal banane (AI) mein 10–45 second lag sakte hain (short + MCQ saath saath).
export const maxDuration = 60;

// Naya segment (recording session) de kar attempt wapas.
async function resume(attemptId: string) {
  const attempt = await prisma.aiTestAttempt.update({
    where: { id: attemptId },
    data: { segmentCount: { increment: 1 } },
  });
  return NextResponse.json({ attempt: studentAttemptView(attempt), segment: attempt.segmentCount - 1 });
}

export async function POST() {
  const { t } = await getServerDict();
  try {
    const { student, denied } = await guardStudent();
    if (denied) return denied;

    const dashboard = await loadStudentDashboard(student);
    if (dashboard.state.stage === "in_progress" && dashboard.state.attemptId) {
      return resume(dashboard.state.attemptId);
    }
    if (dashboard.state.stage !== "ready" || !dashboard.state.paymentId) {
      return jsonError(t.err.cannotStart, 409);
    }
    if (!student.level) {
      return jsonError(t.err.chooseLevelFirst, 409);
    }
    const paymentId = dashboard.state.paymentId;
    // Sawal student ki chuni hui zaban mein (registration / dashboard).
    const testLanguage = parseLocale(student.testLanguage);

    const [settings, level, technology, previous, recentPapers] = await Promise.all([
      getResolvedAiTestSettings(),
      getLevel(student.level),
      student.technologyId
        ? prisma.aiTestTechnology.findUnique({ where: { id: student.technologyId }, select: { aiTopics: true } })
        : Promise.resolve(null),
      // Is student ke apne tamam pichle paper (koi sawal dobara na aaye)…
      prisma.aiTestAttempt.findMany({
        where: { studentId: student.id },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { shortQuestions: true, mcqs: true },
      }),
      // …aur isi technology ke doosre students ke haliya paper (har test doosre se mukhtalif).
      prisma.aiTestAttempt.findMany({
        where: { technologyName: student.technologyName, studentId: { not: student.id } },
        orderBy: { createdAt: "desc" },
        take: 12,
        select: { shortQuestions: true, mcqs: true },
      }),
    ]);
    // Apne sawal pehle (zaroori), phir doosron ke — hadd MAX_AVOID_QUESTIONS.
    const avoidQuestions = [
      ...new Set([...previous, ...recentPapers].flatMap((item) => questionTexts(item.shortQuestions, item.mcqs))),
    ].slice(0, MAX_AVOID_QUESTIONS);

    // Sawal banane ka koi bhi masla (key, waqt, jawab) student ko ek hi saaf paigham.
    let generated: Awaited<ReturnType<typeof generateTestQuestions>>;
    try {
      generated = await generateTestQuestions({
        diplomaName: student.diplomaTypeName,
        technologyName: student.technologyName,
        topics: technology?.aiTopics,
        language: TEST_LANGUAGE_TO_QUESTION[testLanguage],
        level: level.level,
        difficulty: level.difficulty,
        shortCount: level.shortCount,
        mcqCount: level.mcqCount,
        extraNote: settings.aiExtraNote,
        avoidQuestions,
      });
    } catch (error) {
      console.error("[kabiliq-test] questions", error);
      return jsonError(t.err.questionsFailed, 503);
    }

    const result = await prisma.$transaction(async (tx) => {
      // Ek student ki do requests (double click) ek saath na chalein.
      await tx.$queryRaw`SELECT "id" FROM "AiTestStudent" WHERE "id" = ${student.id} FOR UPDATE`;
      const running = await tx.aiTestAttempt.findFirst({
        where: { studentId: student.id, status: "in_progress" },
        select: { id: true },
      });
      if (running) return { resumeId: running.id };

      const claimed = await tx.$executeRaw`
        UPDATE "AiTestPayment"
        SET "attemptsUsed" = "attemptsUsed" + 1, "updatedAt" = NOW()
        WHERE "id" = ${paymentId} AND "studentId" = ${student.id}
          AND "status" = 'approved' AND "attemptsUsed" < "attemptsAllowed"`;
      if (claimed !== 1) return { error: t.err.noAttemptsLeft };

      const attemptNo = (await tx.aiTestAttempt.count({ where: { studentId: student.id } })) + 1;
      const attempt = await tx.aiTestAttempt.create({
        data: {
          studentId: student.id,
          paymentId,
          attemptNo,
          diplomaTypeName: student.diplomaTypeName,
          technologyName: student.technologyName,
          level: level.level,
          levelName: level.name,
          levelDifficulty: level.difficulty,
          language: testLanguage,
          shortQuestions: generated.shortQuestions,
          mcqs: generated.mcqs,
          mcqAnswers: generated.mcqs.map(() => null),
          mcqTotal: generated.mcqs.length,
          aiProvider: generated.provider,
          // Review screen par "AI: provider / model · AI jaiza: 23 sawal check, 2 radd, 2 badle".
          aiModel: `${generated.model} · ${reviewSummary(generated.review)}`.slice(0, 190),
          segmentCount: 1,
        },
      });
      return { attempt };
    });

    if ("resumeId" in result && result.resumeId) return resume(result.resumeId);
    if ("error" in result && result.error) return jsonError(result.error, 409);
    if (!("attempt" in result) || !result.attempt) return jsonError(t.err.startFailed, 500);
    return NextResponse.json({ attempt: studentAttemptView(result.attempt), segment: 0 });
  } catch (error) {
    return studentServerError(error);
  }
}
