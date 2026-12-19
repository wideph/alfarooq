import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getLevel, parseLevel } from "@/lib/ai-test/levels";
import { guardStudent, jsonError, readJson, studentServerError } from "@/lib/ai-test/http";
import { getServerDict } from "@/lib/ai-test/i18n-server";
import { isLocale } from "@/lib/ai-test/i18n";

export const preferredRegion = ["sin1"];

// Student apni qabiliyat ka level aur test ki zaban (ur / en / ar) chunta /
// badalta hai — test se pehle ya fail ke baad. Jari test, review ya pass ke baad nahi.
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
    if (student.resultStatus === "passed") return jsonError(t.err.passedNoChange, 409);
    if (student.resultStatus === "pending") return jsonError(t.err.pendingNoChange, 409);

    const running = await prisma.aiTestAttempt.findFirst({
      where: { studentId: student.id, status: "in_progress" },
      select: { id: true },
    });
    if (running) return jsonError(t.err.runningNoChange, 409);

    await prisma.aiTestStudent.update({ where: { id: student.id }, data: { level, testLanguage } });
    return NextResponse.json({ success: true, level, testLanguage });
  } catch (error) {
    return studentServerError(error);
  }
}
