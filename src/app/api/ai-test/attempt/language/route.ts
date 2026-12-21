import { NextResponse } from "next/server";
import type { AiTestAttempt, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isAttemptExpired } from "@/lib/ai-test/state";
import { readMcqs, readShortQuestions, studentAttemptView } from "@/lib/ai-test/attempts";
import { applyTranslation, paperHasLanguage, translatePaper } from "@/lib/ai-test/question-translate";
import { guardStudent, jsonError, readJson, str, studentServerError } from "@/lib/ai-test/http";
import { getServerDict } from "@/lib/ai-test/i18n-server";
import { isLocale, parseLocale, type Locale } from "@/lib/ai-test/i18n";
import { rateLimitWait, recordAttempt, retryMinutes } from "@/lib/rate-limit";
import type { McqQuestion, ShortQuestion } from "@/lib/ai-test/questions";

export const preferredRegion = ["sin1"];
export const maxDuration = 60;

// Test ke dauran sawalon ki zaban badalna (ur / en / ar). Pehli dafa us zaban ka tarjuma AI se (short ek call, MCQ
// 6-6 ke hisse saath saath), phir attempt mein mehfooz — wapas ya dobara usi zaban par koi AI call nahi. Sahih jawab /
// tarteeb wahi. Agla test bhi isi zaban mein (student ki zaban badal jati hai).

// AI kharch ki hadd: ek test mein zyada se zyada 4 tarjume ki koshishen (2 nayi zabanen + 2 dobara), 3 ghante ki
// khirki (test ki poori muddat). Kamyab tarjuma mehfooz rehta hai, is liye aam student kabhi is hadd tak nahi pohnchta.
const MAX_RUNS = 4;
const RUN_WINDOW_MS = 3 * 60 * 60 * 1000;

type LangOutcome = { attempt: AiTestAttempt | null; ok: boolean };

// Ek hi test + zaban ki do saath aayi requests (do tabs / do click): AI sirf ek dafa — doosri request pehli ka
// nateeja hi le leti hai.
const inFlight = new Map<string, Promise<LangOutcome>>();

async function translateAndSave(attemptId: string, short: ShortQuestion[], mcqs: McqQuestion[], language: Locale): Promise<LangOutcome> {
  let result;
  try {
    result = await translatePaper(short, mcqs, language);
  } catch (error) {
    console.error("[kabiliq-test] translate", error);
    return { attempt: null, ok: false };
  }
  if (result.error) console.error("[kabiliq-test] translate", result.error);
  if (!result.parts.length) return { attempt: null, ok: false };

  // Kamyab hisse mehfooz (aadha bhi — agli koshish sirf baqi hisse ki). Taaza copy (row lock ke saath) par jorna,
  // taake saath chalti doosri zaban ka mehfooz tarjuma mit na jaye.
  const saved = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "AiTestAttempt" WHERE "id" = ${attemptId} FOR UPDATE`;
    const latest = await tx.aiTestAttempt.findUnique({ where: { id: attemptId } });
    if (!latest) return null;
    const latestShort = readShortQuestions(latest.shortQuestions);
    const latestMcqs = readMcqs(latest.mcqs);
    // Paper test ke dauran kabhi nahi badalta — phir bhi ginti mukhtalif ho to kuch na jorna.
    if (latestShort.length !== short.length || latestMcqs.length !== mcqs.length) return latest;
    const merged = applyTranslation(latestShort, latestMcqs, language, result.parts);
    return tx.aiTestAttempt.update({
      where: { id: attemptId },
      data: {
        shortQuestions: merged.short as unknown as Prisma.InputJsonValue,
        mcqs: merged.mcqs as unknown as Prisma.InputJsonValue,
      },
    });
  });
  return { attempt: saved, ok: !result.error && Boolean(saved) };
}

export async function POST(request: Request) {
  const { t } = await getServerDict();
  try {
    const { student, denied } = await guardStudent();
    if (denied) return denied;
    const body = await readJson(request);
    const language = body.language;
    if (!isLocale(language)) return jsonError(t.err.language);

    const attempt = await prisma.aiTestAttempt.findUnique({ where: { id: str(body.attemptId, 60) } });
    if (!attempt || attempt.studentId !== student.id) return jsonError(t.err.attemptNotFound, 404);
    if (attempt.status !== "in_progress" || isAttemptExpired(attempt, new Date())) {
      return jsonError(t.err.alreadySubmitted, 409);
    }

    let current = attempt;
    const original = parseLocale(attempt.language);
    const short = readShortQuestions(attempt.shortQuestions);
    const mcqs = readMcqs(attempt.mcqs);
    if (!paperHasLanguage(original, short, mcqs, language)) {
      const flightKey = `${attempt.id}:${language}`;
      let job = inFlight.get(flightKey);
      if (!job) {
        // Hadd ki jaanch aur ginti ek saath (beech mein koi await nahi — saath aayi requests hadd se aage na nikal saken).
        const capKey = `kq-lang:${attempt.id}`;
        const wait = rateLimitWait([{ key: capKey, limit: MAX_RUNS }]);
        if (wait) {
          return NextResponse.json({ error: t.err.tooMany(retryMinutes(wait)) }, { status: 429, headers: { "Retry-After": String(wait) } });
        }
        recordAttempt([capKey], RUN_WINDOW_MS);
        job = translateAndSave(attempt.id, short, mcqs, language).finally(() => inFlight.delete(flightKey));
        inFlight.set(flightKey, job);
      }
      const outcome = await job;
      if (!outcome.ok || !outcome.attempt) return jsonError(t.err.translateFailed, 503);
      current = outcome.attempt;
    }

    // Recording ke waqt wala "lang" nishan client agli progress save ke saath bhejta hai (events ek hi raaste se).
    await prisma.aiTestStudent.update({ where: { id: student.id }, data: { testLanguage: language } });
    return NextResponse.json({ attempt: studentAttemptView(current, language) });
  } catch (error) {
    return studentServerError(error);
  }
}
