import type { AiTestStudent } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { finalizeStaleAttempts } from "@/lib/ai-test/attempts";
import { computeDashboardState } from "@/lib/ai-test/state";
import { getResolvedAiTestSettings, publicAiTestSettings } from "@/lib/ai-test/settings";
import { getAllLevels, publicLevels } from "@/lib/ai-test/levels";

// Student dashboard / test page ka poora haal (ek jagah se).
export async function loadStudentDashboard(studentRow: AiTestStudent) {
  const finalized = await finalizeStaleAttempts(studentRow.id);
  const [student, payments, attempts, settings, levels] = await Promise.all([
    finalized > 0 ? prisma.aiTestStudent.findUnique({ where: { id: studentRow.id } }) : Promise.resolve(studentRow),
    prisma.aiTestPayment.findMany({
      where: { studentId: studentRow.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.aiTestAttempt.findMany({
      where: { studentId: studentRow.id, status: "in_progress" },
      select: { id: true, status: true, startedAt: true },
    }),
    getResolvedAiTestSettings(),
    getAllLevels(),
  ]);
  const current = student || studentRow;
  const state = computeDashboardState({ student: current, payments, attempts, now: new Date() });
  const latest = payments[0] || null;

  return {
    student: {
      name: current.name,
      fatherName: current.fatherName,
      email: current.email,
      diplomaTypeName: current.diplomaTypeName,
      technologyName: current.technologyName,
      level: current.level,
      levelName: levels.find((item) => item.level === current.level)?.name ?? "",
      resultStatus: current.resultStatus,
      resultReason: current.resultStatus === "failed" ? current.resultReason : "",
      resultAt: current.resultAt?.toISOString() ?? null,
    },
    state,
    latestPayment: latest
      ? {
          status: latest.status,
          feeAmount: latest.feeAmount,
          discountAmount: latest.discountAmount,
          amountDue: latest.amountDue,
          discountCode: latest.discountCode,
          adminNote: latest.status === "rejected" ? latest.adminNote : "",
          createdAt: latest.createdAt.toISOString(),
        }
      : null,
    settings: publicAiTestSettings(settings),
    // Student apna level khud chunta / badalta hai (test shuru hone se pehle).
    levels: publicLevels(levels),
  };
}

export type StudentDashboardData = Awaited<ReturnType<typeof loadStudentDashboard>>;
