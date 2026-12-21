import type { AiTestCertificate, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { pickName, readI18n, readProgramField, withProgramField } from "@/lib/ai-test/content";
import { generateCertificateCode } from "@/lib/ai-test/certificate-code";
import { LOCALES, type Locale } from "@/lib/ai-test/i18n";
import { getLevel, levelNames } from "@/lib/ai-test/levels";

// Kabiliq certificate (docs/ai-test-module/02_KABILIQ_UPGRADE.md §1.7):
// admin ke Pass par jari, Fail par revoke, dobara Pass par wapas valid. Number
// kabhi nahi badalta; "refresh" sirf naam / diploma ke snapshot taaza karta hai.

export const RESULT_CHANGED_REASON = "Result changed to fail";

export type CertificateTexts = Record<Locale, { diploma: string; technology: string; level: string }>;

// Browser renderer (canvas → PDF) aur verify page ke liye — sirf public maloomat.
export type CertificateView = {
  code: string;
  status: "valid" | "revoked";
  issuedAt: string;
  holderName: string;
  fatherName: string;
  holderNameNative: string;
  fatherNameNative: string;
  level: number | null;
  texts: CertificateTexts;
  // Medical / sehat ke shobe ka certificate — is par "ye license nahi" wali line chhapti hai.
  medical: boolean;
  verifyUrl: string;
  // Home page ka namoona (asal certificate nahi) — "SAMPLE" ki mohr.
  sample?: boolean;
};

export function readCertificateTexts(value: Prisma.JsonValue | null | undefined, fallback: {
  diploma: string;
  technology: string;
  level: string;
}): CertificateTexts {
  const raw = readI18n(value);
  const result = {} as CertificateTexts;
  for (const locale of LOCALES) {
    result[locale] = {
      diploma: raw[locale]?.diploma || fallback.diploma,
      technology: raw[locale]?.technology || fallback.technology,
      level: raw[locale]?.level || fallback.level,
    };
  }
  return result;
}

export function certificateView(row: AiTestCertificate, portalUrl: string): CertificateView {
  return {
    code: row.code,
    status: row.status === "revoked" ? "revoked" : "valid",
    issuedAt: row.issuedAt.toISOString(),
    holderName: row.holderName,
    fatherName: row.fatherName,
    holderNameNative: row.holderNameNative,
    fatherNameNative: row.fatherNameNative,
    level: row.level,
    texts: readCertificateTexts(row.i18n, {
      diploma: row.diplomaTypeName,
      technology: row.technologyName,
      level: row.level ? `Level ${row.level}` : "",
    }),
    medical: readProgramField(row.i18n) === "medical",
    verifyUrl: `${portalUrl}/verify/${row.code}`,
  };
}

// Student + attempt se naam aur teeno zabanon ke diploma / technology / level.
async function buildSnapshot(attempt: {
  studentId: string;
  diplomaTypeName: string;
  technologyName: string;
  level: number | null;
  levelName: string;
}) {
  const student = await prisma.aiTestStudent.findUnique({
    where: { id: attempt.studentId },
    include: { diplomaType: true, technology: true },
  });
  if (!student) return null;
  // Test wali technology: student ab bhi usi par hai (naam snapshot milte hain) to us ki maujooda (admin ke badle hue
  // naam / tarjume samet); warna student naya test (doosri technology) shuru kar chuka — test ke naam se talash.
  // Is ke baghair "Details refresh" purane certificate par nayi technology likh deta.
  const sameExam =
    student.technologyName === attempt.technologyName && student.diplomaTypeName === attempt.diplomaTypeName;
  let technology: { name: string; i18n: Prisma.JsonValue } | null = sameExam ? student.technology : null;
  let diplomaType: { name: string; i18n: Prisma.JsonValue } | null = sameExam ? student.diplomaType : null;
  if (!sameExam) {
    const found = await prisma.aiTestTechnology.findFirst({
      where: { name: attempt.technologyName, diplomaType: { name: attempt.diplomaTypeName } },
      include: { diplomaType: true },
    });
    technology = found;
    diplomaType = found?.diplomaType ?? null;
  }
  const level = attempt.level ? await getLevel(attempt.level) : null;
  const levels = level ? levelNames(level) : null;
  const texts = {} as CertificateTexts;
  for (const locale of LOCALES) {
    texts[locale] = {
      diploma: diplomaType ? pickName(diplomaType.name, diplomaType.i18n, locale) : attempt.diplomaTypeName,
      technology: technology ? pickName(technology.name, technology.i18n, locale) : attempt.technologyName,
      level: levels?.[locale] || attempt.levelName,
    };
  }
  return {
    holderName: student.name,
    fatherName: student.fatherName,
    holderNameNative: student.nameNative,
    fatherNameNative: student.fatherNameNative,
    diplomaTypeName: diplomaType?.name || attempt.diplomaTypeName,
    technologyName: technology?.name || attempt.technologyName,
    level: attempt.level,
    // Diploma ka shoba (medical / technical) bhi snapshot mein — baad mein diploma badle to certificate wahi rahe.
    i18n: withProgramField(texts, readProgramField(diplomaType?.i18n)) as unknown as Prisma.InputJsonValue,
  };
}

function isUniqueError(error: unknown) {
  return (error as { code?: string } | null)?.code === "P2002";
}

// Pass hone par: naya certificate (ya pehle wala revoke ho to wapas valid).
export async function issueCertificateForAttempt(attemptId: string): Promise<AiTestCertificate | null> {
  const attempt = await prisma.aiTestAttempt.findUnique({ where: { id: attemptId } });
  if (!attempt || attempt.status !== "passed") return null;
  const existing = await prisma.aiTestCertificate.findUnique({ where: { attemptId } });
  if (existing) {
    if (existing.status === "revoked" && existing.revokeReason === RESULT_CHANGED_REASON) {
      return prisma.aiTestCertificate.update({
        where: { id: existing.id },
        data: { status: "valid", revokedAt: null, revokeReason: "" },
      });
    }
    return existing;
  }
  const snapshot = await buildSnapshot(attempt);
  if (!snapshot) return null;
  for (let tryNo = 0; tryNo < 5; tryNo += 1) {
    try {
      return await prisma.aiTestCertificate.create({
        data: {
          ...snapshot,
          code: generateCertificateCode(),
          studentId: attempt.studentId,
          attemptId,
          issuedAt: attempt.decidedAt || new Date(),
        },
      });
    } catch (error) {
      if (!isUniqueError(error)) throw error;
      // Attempt par certificate kisi doosri request ne bana diya → wahi.
      const raced = await prisma.aiTestCertificate.findUnique({ where: { attemptId } });
      if (raced) return raced;
    }
  }
  throw new Error("Certificate number nahi ban saka");
}

// Pass → Fail: certificate revoke (wajah se pata chale ke dobara Pass par wapas valid ho).
export async function revokeCertificateForAttempt(attemptId: string) {
  await prisma.aiTestCertificate.updateMany({
    where: { attemptId, status: "valid" },
    data: { status: "revoked", revokedAt: new Date(), revokeReason: RESULT_CHANGED_REASON },
  });
}

// Admin "Details refresh": student ka naam / diploma badla ho to wahi number, naye naam.
export async function refreshCertificate(id: string) {
  const row = await prisma.aiTestCertificate.findUnique({ where: { id }, include: { attempt: true } });
  if (!row) return null;
  if (!row.studentId) return row;
  const snapshot = await buildSnapshot({
    studentId: row.studentId,
    diplomaTypeName: row.attempt?.diplomaTypeName || row.diplomaTypeName,
    technologyName: row.attempt?.technologyName || row.technologyName,
    level: row.attempt?.level ?? row.level,
    levelName: row.attempt?.levelName || "",
  });
  if (!snapshot) return row;
  return prisma.aiTestCertificate.update({ where: { id }, data: snapshot });
}

// Student dashboard: pass hai to AAKHRI PASS ATTEMPT ka apna certificate (na ho — purana pass / jari karte waqt
// error — to yahin jari). Ab student kai technologies mein pass ho sakta hai: "sab se naya certificate" doosri
// technology ka ho sakta hai, is liye pehle attempt se talash, phir hi aakhri certificate.
export async function getStudentCertificate(student: { id: string; resultStatus: string }) {
  if (student.resultStatus === "passed") {
    const passed = await prisma.aiTestAttempt.findFirst({
      where: { studentId: student.id, status: "passed" },
      orderBy: { decidedAt: "desc" },
      select: { id: true },
    });
    if (passed) {
      const own = await prisma.aiTestCertificate.findUnique({ where: { attemptId: passed.id } });
      if (own) return own;
      try {
        const issued = await issueCertificateForAttempt(passed.id);
        if (issued) return issued;
      } catch (error) {
        console.error("[kabiliq-test] certificate", error);
      }
    }
  }
  return prisma.aiTestCertificate.findFirst({
    where: { studentId: student.id },
    orderBy: { issuedAt: "desc" },
  });
}
