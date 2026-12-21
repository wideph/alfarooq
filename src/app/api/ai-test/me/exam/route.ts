import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { finalizeStaleAttempts } from "@/lib/ai-test/attempts";
import { getLevel, parseLevel } from "@/lib/ai-test/levels";
import { guardStudent, jsonError, readJson, str, studentServerError } from "@/lib/ai-test/http";
import { getServerDict } from "@/lib/ai-test/i18n-server";
import { isLocale } from "@/lib/ai-test/i18n";
import { computeDashboardState, examChangeMode } from "@/lib/ai-test/state";

export const preferredRegion = ["sin1"];

// Student ka agla imtihan: technology (kisi bhi chalu program ki), level aur test ki zaban.
//   • Test se pehle (fees / slip / ijazat / tayyar, ya fail ke baad dobara moqa) → sirf chunao badalta hai, fees wahi.
//   • Pass ke baad, ya fail ke baad jab moqe khatam → "naya test": pichla natija mehfooz (certificate wahi rehta
//     hai), purani fees ke bache moqe band, nayi fees se naya test.
//   • Jari test, review, ya admin ke "dobara test band" par kuch nahi badalta (us ko sirf admin kholta hai).
export async function POST(request: Request) {
  try {
    const { student, denied } = await guardStudent();
    if (denied) return denied;
    const { t } = await getServerDict();
    const body = await readJson(request);

    const level = parseLevel(body.level);
    const testLanguage = body.testLanguage === undefined ? student.testLanguage : body.testLanguage;
    if (!level) return jsonError(t.err.level);
    if (!isLocale(testLanguage)) return jsonError(t.err.language);
    if (!(await getLevel(level)).isActive) return jsonError(t.err.levelUnavailable);

    const technologyId = body.technologyId === undefined ? student.technologyId : str(body.technologyId, 64);
    if (!technologyId) return jsonError(t.err.technology);
    const technology = await prisma.aiTestTechnology.findFirst({
      where: { id: technologyId, isActive: true, diplomaType: { isActive: true } },
      include: { diplomaType: { select: { id: true, name: true } } },
    });
    if (!technology) return jsonError(t.err.tradeUnavailable);

    const choice = {
      level,
      testLanguage,
      technologyId: technology.id,
      diplomaTypeId: technology.diplomaType.id,
      technologyName: technology.name,
      diplomaTypeName: technology.diplomaType.name,
    };

    // 3 ghante se purane jari test pehle band (dashboard jaisa), taa ke marhala sahih nikle.
    await finalizeStaleAttempts(student.id);

    const mode = await prisma.$transaction(async (tx) => {
      // Ek student ki do requests (double click / do tab) ek saath na chalein — aur marhala (change / new / locked)
      // lock ke BAAD taaza data se, warna beech mein admin ka faisla / doosri tab ka badlao nazar-andaz ho jata.
      await tx.$queryRaw`SELECT "id" FROM "AiTestStudent" WHERE "id" = ${student.id} FOR UPDATE`;
      const fresh = await tx.aiTestStudent.findUnique({ where: { id: student.id } });
      if (!fresh) throw new Error("EXAM_LOCKED");
      const running = await tx.aiTestAttempt.findMany({
        where: { studentId: student.id, status: { in: ["in_progress", "submitted"] } },
        select: { id: true, status: true, startedAt: true },
      });
      if (running.length > 0) throw new Error("EXAM_LOCKED");
      const payments = await tx.aiTestPayment.findMany({
        where: { studentId: student.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      });
      const state = computeDashboardState({ student: fresh, payments, attempts: running, now: new Date() });
      const allowed = examChangeMode(state.stage, fresh.resultStatus, fresh.isActive);
      if (allowed === "locked") throw new Error("EXAM_LOCKED");

      if (allowed === "new") {
        // Pichli fees ke bache moqe band (pass ke baad ka "dobara moqa" naye shobe ki muft fees na bane).
        await tx.$executeRaw`
          UPDATE "AiTestPayment"
          SET "attemptsAllowed" = "attemptsUsed", "updatedAt" = NOW()
          WHERE "studentId" = ${student.id} AND "status" = 'approved' AND "attemptsUsed" < "attemptsAllowed"`;
        await tx.aiTestStudent.update({
          where: { id: student.id },
          // "retakeBlocked" yahan nahi chhera jata — "dobara test band" sirf admin kholta hai.
          data: { ...choice, resultStatus: "none", resultReason: "", resultAt: null },
        });
      } else {
        await tx.aiTestStudent.update({ where: { id: student.id }, data: choice });
      }
      return allowed;
    });

    return NextResponse.json({ success: true, mode });
  } catch (error) {
    if (error instanceof Error && error.message === "EXAM_LOCKED") {
      const { t } = await getServerDict();
      return jsonError(t.err.examLocked, 409);
    }
    return studentServerError(error);
  }
}
