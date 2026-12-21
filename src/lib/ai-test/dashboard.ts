import type { AiTestStudent } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { finalizeStaleAttempts } from "@/lib/ai-test/attempts";
import { certificateView, getStudentCertificate, readCertificateTexts } from "@/lib/ai-test/certificates";
import { pickName } from "@/lib/ai-test/content";
import { parseLocale, type Locale } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getPublicPortalUrl } from "@/lib/ai-test/portal-server";
import { computeDashboardState, examChangeMode } from "@/lib/ai-test/state";
import { getResolvedAiTestSettings, publicAiTestSettings } from "@/lib/ai-test/settings";
import { getAllLevels, levelText, publicLevels } from "@/lib/ai-test/levels";

// Student dashboard / test page ka poora haal (ek jagah se), student ki zaban mein.
export async function loadStudentDashboard(studentRow: AiTestStudent, localeArg?: Locale) {
  const locale = localeArg ?? (await getLocale());
  const finalized = await finalizeStaleAttempts(studentRow.id);
  const [student, payments, attempts, settings, levels, diploma, technology] = await Promise.all([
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
    studentRow.diplomaTypeId
      ? prisma.aiTestDiplomaType.findUnique({ where: { id: studentRow.diplomaTypeId }, select: { name: true, i18n: true } })
      : Promise.resolve(null),
    studentRow.technologyId
      ? prisma.aiTestTechnology.findUnique({ where: { id: studentRow.technologyId }, select: { name: true, i18n: true } })
      : Promise.resolve(null),
  ]);
  const current = student || studentRow;
  const state = computeDashboardState({ student: current, payments, attempts, now: new Date() });
  const latest = payments[0] || null;
  const level = levels.find((item) => item.level === current.level);

  // Pass ke baad certificate (na ho to yahin jari).
  const certificateRow =
    current.resultStatus === "passed" || state.stage === "passed" ? await getStudentCertificate(current) : null;
  const portalUrl = certificateRow ? await getPublicPortalUrl(settings.testDomain) : "";
  const certificate = certificateRow ? certificateView(certificateRow, portalUrl) : null;
  // Tamam certificates (kai technologies / levels) — naya test shuru karne ke baad bhi purane yahan nazar aate hain.
  const certificateRows = await prisma.aiTestCertificate.findMany({
    where: { studentId: current.id },
    orderBy: { issuedAt: "desc" },
    take: 30,
    select: { code: true, status: true, issuedAt: true, level: true, technologyName: true, i18n: true },
  });

  return {
    locale,
    student: {
      name: current.name,
      fatherName: current.fatherName,
      nameNative: current.nameNative,
      fatherNameNative: current.fatherNameNative,
      email: current.email,
      diplomaTypeName: diploma ? pickName(diploma.name, diploma.i18n, locale) : current.diplomaTypeName,
      technologyName: technology ? pickName(technology.name, technology.i18n, locale) : current.technologyName,
      level: current.level,
      levelName: level ? levelText(level, locale).name : "",
      testLanguage: parseLocale(current.testLanguage),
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
    settings: publicAiTestSettings(settings, locale),
    // Student apna level khud chunta / badalta hai (test shuru hone se pehle).
    levels: publicLevels(levels, locale),
    certificate,
    certificates: certificateRows.map((row) => ({
      code: row.code,
      valid: row.status !== "revoked",
      issuedAt: row.issuedAt.toISOString(),
      level: row.level,
      technology: readCertificateTexts(row.i18n, { diploma: "", technology: row.technologyName, level: "" })[locale].technology,
    })),
    // Agla imtihan: technology / level / zaban badalna (change) ya naya test (new) — ya abhi nahi (locked).
    exam: {
      mode: examChangeMode(state.stage, current.resultStatus, current.isActive),
      technologyId: current.technologyId,
    },
  };
}

export type StudentDashboardData = Awaited<ReturnType<typeof loadStudentDashboard>>;
