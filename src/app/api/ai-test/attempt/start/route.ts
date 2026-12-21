import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loadStudentDashboard } from "@/lib/ai-test/dashboard";
import { studentAttemptView } from "@/lib/ai-test/attempts";
import { buildAvoidList, generateTestQuestions, questionTexts, reviewSummary, type GeneratedQuestions } from "@/lib/ai-test/questions";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";
import { getLevel } from "@/lib/ai-test/levels";
import { guardStudent, jsonError, studentServerError } from "@/lib/ai-test/http";
import { getServerDict } from "@/lib/ai-test/i18n-server";
import { parseLocale, type Locale } from "@/lib/ai-test/i18n";
import { TEST_LANGUAGE_TO_QUESTION } from "@/lib/ai-test/texts";
import { getOutline, outlineTopicsForLevel, technologyOutlineKey } from "@/lib/ai-test/outlines";

export const preferredRegion = ["sin1"];
// Sawal banane (AI) mein 10–45 second lag sakte hain (short + MCQ saath saath).
export const maxDuration = 60;

// Ek student + ek moqe ka paper ek waqt mein sirf ek dafa banta hai: AI ke 10–45 second ke dauran page reload / doosri
// tab se doosri request aaye to woh nayi generation (poore tokens dobara) shuru nahi karti, pehli ka intezar karti hai;
// phir transaction mein ek attempt banata hai, doosra usi ko "resume" karta hai. (Har server instance ka apna — request
// doosre instance par jaye to bas bachat nahi, nuqsan bhi nahi.)
type PaperJob = { generated: GeneratedQuestions; level: Awaited<ReturnType<typeof getLevel>> } | { failed: true };
const papersInFlight = new Map<string, Promise<PaperJob>>();

// Naya segment (recording session) de kar attempt wapas — student ki maujooda zaban mein (test ke dauran badli ho
// aur tarjuma mehfooz ho to wahi).
async function resume(attemptId: string, display: Locale) {
  const attempt = await prisma.aiTestAttempt.update({
    where: { id: attemptId },
    data: { segmentCount: { increment: 1 } },
  });
  return NextResponse.json({ attempt: studentAttemptView(attempt, display), segment: attempt.segmentCount - 1 });
}

export async function POST() {
  const { t } = await getServerDict();
  try {
    const { student, denied } = await guardStudent();
    if (denied) return denied;

    const dashboard = await loadStudentDashboard(student);
    if (dashboard.state.stage === "in_progress" && dashboard.state.attemptId) {
      return resume(dashboard.state.attemptId, parseLocale(student.testLanguage));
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
    const studentLevel = student.level;

    const preparePaper = async (): Promise<PaperJob> => {
      const [settings, level, technology, previous, recentPapers] = await Promise.all([
        getResolvedAiTestSettings(),
        getLevel(studentLevel),
        student.technologyId
          ? prisma.aiTestTechnology.findUnique({
              where: { id: student.technologyId },
              select: { name: true, i18n: true, aiTopics: true },
            })
          : Promise.resolve(null),
        // Is student ke apne pichle paper isi technology mein — sab levels / zabanein (koi sawal dobara na aaye;
        // doosri technology ke sawal prompt mein faltu tokens hote)…
        prisma.aiTestAttempt.findMany({
          where: { studentId: student.id, technologyName: student.technologyName },
          orderBy: { createdAt: "desc" },
          take: 10,
          select: { shortQuestions: true, mcqs: true },
        }),
        // …aur doosre students ke haliya paper — sirf isi technology + level + zaban ke (Urdu level-1 test ko Arabic
        // level-5 ke sawal bhejna faltu tokens the; har call mein yehi list jati hai).
        prisma.aiTestAttempt.findMany({
          where: { technologyName: student.technologyName, studentId: { not: student.id }, level: studentLevel, language: testLanguage },
          orderBy: { createdAt: "desc" },
          take: 3,
          select: { shortQuestions: true, mcqs: true },
        }),
      ]);
      // Apne sawal pehle (zaroori), phir doosron ke (hadd 30) — kul hadd 90. Jaiza sirf apne sawal dekhta hai.
      const { avoidQuestions, ownQuestions } = buildAvoidList(
        previous.flatMap((item) => questionTexts(item.shortQuestions, item.mcqs)),
        recentPapers.flatMap((item) => questionTexts(item.shortQuestions, item.mcqs))
      );

      // Course outline (website par wahi) — test hamesha isi ke level 1…L ke topics se. Outline na ho (admin ki nayi
      // technology) to pehle jaisa: admin ke topics / AI ka apna nisab.
      const outlineKey = technology ? technologyOutlineKey(technology) : null;
      const outlineEntry = outlineKey ? getOutline(outlineKey) : null;
      const outline = outlineEntry ? outlineTopicsForLevel(outlineEntry, level.level) : undefined;

      // Sawal banane ka koi bhi masla (key, waqt, jawab) student ko ek hi saaf paigham.
      try {
        const generated = await generateTestQuestions({
          diplomaName: student.diplomaTypeName,
          technologyName: student.technologyName,
          topics: outline ? undefined : technology?.aiTopics,
          outline,
          language: TEST_LANGUAGE_TO_QUESTION[testLanguage],
          level: level.level,
          difficulty: level.difficulty,
          shortCount: level.shortCount,
          mcqCount: level.mcqCount,
          extraNote: settings.aiExtraNote,
          avoidQuestions,
          ownQuestions,
        });
        return { generated, level };
      } catch (error) {
        console.error("[kabiliq-test] questions", error);
        return { failed: true };
      }
    };

    // Chabi mein chunao bhi (shoba / level / zaban) — beech mein chunao badla to purani generation ka intezar nahi.
    const jobKey = [student.id, paymentId, student.technologyId ?? student.technologyName, studentLevel, testLanguage].join(":");
    let job = papersInFlight.get(jobKey);
    if (!job) {
      const created = preparePaper();
      papersInFlight.set(jobKey, created);
      const clear = () => {
        if (papersInFlight.get(jobKey) === created) papersInFlight.delete(jobKey);
      };
      created.then(clear, clear);
      job = created;
    }
    const paper = await job;
    if ("failed" in paper) return jsonError(t.err.questionsFailed, 503);
    const { generated, level } = paper;

    const result = await prisma.$transaction(async (tx) => {
      // Ek student ki do requests (double click) ek saath na chalein.
      await tx.$queryRaw`SELECT "id" FROM "AiTestStudent" WHERE "id" = ${student.id} FOR UPDATE`;
      const running = await tx.aiTestAttempt.findFirst({
        where: { studentId: student.id, status: "in_progress" },
        select: { id: true },
      });
      if (running) return { resumeId: running.id };

      // AI ke 10–45 second ke dauran student ne (doosri tab se) technology / level / zaban badal di ho to ye paper
      // purane chunao ka hai — moqa (fees) kharch kiye baghair rok dein; student dobara "Test shuru" dabaye.
      const fresh = await tx.aiTestStudent.findUnique({
        where: { id: student.id },
        select: { technologyId: true, technologyName: true, level: true, testLanguage: true },
      });
      if (
        !fresh ||
        fresh.technologyId !== student.technologyId ||
        fresh.technologyName !== student.technologyName ||
        fresh.level !== student.level ||
        fresh.testLanguage !== student.testLanguage
      ) {
        return { error: t.err.cannotStart };
      }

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

    if ("resumeId" in result && result.resumeId) return resume(result.resumeId, testLanguage);
    if ("error" in result && result.error) return jsonError(result.error, 409);
    if (!("attempt" in result) || !result.attempt) return jsonError(t.err.startFailed, 500);
    return NextResponse.json({ attempt: studentAttemptView(result.attempt), segment: 0 });
  } catch (error) {
    return studentServerError(error);
  }
}
