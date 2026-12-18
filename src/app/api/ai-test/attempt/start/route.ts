import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loadStudentDashboard } from "@/lib/ai-test/dashboard";
import { studentAttemptView } from "@/lib/ai-test/attempts";
import { generateTestQuestions, questionTexts } from "@/lib/ai-test/questions";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";
import { getLevel } from "@/lib/ai-test/levels";
import { guardStudent, jsonError, serverError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];
// AI sawal banane mein 10–45 second lag sakte hain (short + MCQ saath saath).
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
  try {
    const { student, denied } = await guardStudent();
    if (denied) return denied;

    const dashboard = await loadStudentDashboard(student);
    if (dashboard.state.stage === "in_progress" && dashboard.state.attemptId) {
      return resume(dashboard.state.attemptId);
    }
    if (dashboard.state.stage !== "ready" || !dashboard.state.paymentId) {
      return jsonError("ابھی ٹیسٹ شروع نہیں ہو سکتا — صفحہ دوبارہ کھولیں۔", 409);
    }
    if (!student.level) {
      return jsonError("پہلے ڈیش بورڈ پر اپنی قابلیت کا لیول منتخب کریں۔", 409);
    }
    const paymentId = dashboard.state.paymentId;

    const [settings, level, technology, previous] = await Promise.all([
      getResolvedAiTestSettings(),
      getLevel(student.level),
      student.technologyId
        ? prisma.aiTestTechnology.findUnique({ where: { id: student.technologyId }, select: { aiTopics: true } })
        : Promise.resolve(null),
      prisma.aiTestAttempt.findMany({
        where: { studentId: student.id },
        orderBy: { createdAt: "desc" },
        take: 3,
        select: { shortQuestions: true, mcqs: true },
      }),
    ]);

    const generated = await generateTestQuestions({
      diplomaName: student.diplomaTypeName,
      technologyName: student.technologyName,
      topics: technology?.aiTopics,
      language: settings.questionLanguage,
      level: level.level,
      difficulty: level.difficulty,
      shortCount: level.shortCount,
      mcqCount: level.mcqCount,
      extraNote: settings.aiExtraNote,
      avoidQuestions: previous.flatMap((item) => questionTexts(item.shortQuestions, item.mcqs)),
    });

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
      if (claimed !== 1) return { error: "اس فیس پر ٹیسٹ کے مواقع ختم ہو چکے ہیں۔" };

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
          shortQuestions: generated.shortQuestions,
          mcqs: generated.mcqs,
          mcqAnswers: generated.mcqs.map(() => null),
          mcqTotal: generated.mcqs.length,
          aiProvider: generated.provider,
          aiModel: generated.model,
          segmentCount: 1,
        },
      });
      return { attempt };
    });

    if ("resumeId" in result && result.resumeId) return resume(result.resumeId);
    if ("error" in result && result.error) return jsonError(result.error, 409);
    if (!("attempt" in result) || !result.attempt) return jsonError("ٹیسٹ شروع نہیں ہو سکا۔", 500);
    return NextResponse.json({ attempt: studentAttemptView(result.attempt), segment: 0 });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("AI ")) {
      return jsonError("سوالات تیار نہیں ہو سکے، چند لمحے بعد دوبارہ کوشش کریں۔", 503);
    }
    return serverError(error);
  }
}
