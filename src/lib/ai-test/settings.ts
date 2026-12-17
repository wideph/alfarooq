import { unstable_cache } from "next/cache";
import type { AiTestSettings } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_DATA_DISCLAIMER,
  DEFAULT_PAYMENT_WARNING,
  DEFAULT_PORTAL_TITLE,
  DEFAULT_TEST_WARNING,
  isQuestionLanguage,
  type QuestionLanguage,
} from "@/lib/ai-test/texts";

export const AI_TEST_SETTINGS_ID = "default";
export const AI_TEST_HOST_TAG = "ai-test-host";

export async function getAiTestSettings(): Promise<AiTestSettings> {
  const existing = await prisma.aiTestSettings.findUnique({ where: { id: AI_TEST_SETTINGS_ID } });
  if (existing) return existing;
  return prisma.aiTestSettings.upsert({
    where: { id: AI_TEST_SETTINGS_ID },
    create: { id: AI_TEST_SETTINGS_ID },
    update: {},
  });
}

// Domain normalize: "https://Test.Example.com/abc" → "test.example.com".
export function normalizeTestDomain(value: string): string {
  let host = (value || "").trim().toLowerCase();
  if (!host) return "";
  host = host.replace(/^[a-z]+:\/\//, "");
  host = host.split("/")[0].split("?")[0].split("#")[0];
  host = host.split(":")[0];
  host = host.replace(/\.$/, "");
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) return "";
  return host;
}

// Middleware ke liye (via /api/ai-test/host): data cache + tag, settings save
// par revalidateTag(AI_TEST_HOST_TAG). Table na ho (migration baqi) to "".
export const getCachedTestDomain = unstable_cache(
  async () => {
    try {
      const row = await prisma.aiTestSettings.findUnique({
        where: { id: AI_TEST_SETTINGS_ID },
        select: { testDomain: true },
      });
      return normalizeTestDomain(row?.testDomain || "");
    } catch {
      return "";
    }
  },
  ["ai-test-host"],
  { revalidate: 300, tags: [AI_TEST_HOST_TAG] }
);

export type ResolvedAiTestSettings = {
  testDomain: string;
  portalTitle: string;
  feeAmount: number;
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban: string;
  bankNote: string;
  paymentWarning: string;
  testWarning: string;
  dataDisclaimer: string;
  resetEmail: string;
  waitHours: number;
  attemptsPerFee: number;
  shortQuestionCount: number;
  mcqCount: number;
  questionLanguage: QuestionLanguage;
  aiExtraNote: string;
};

export function resolveAiTestSettings(row: AiTestSettings): ResolvedAiTestSettings {
  return {
    testDomain: normalizeTestDomain(row.testDomain),
    portalTitle: row.portalTitle.trim() || DEFAULT_PORTAL_TITLE,
    feeAmount: Math.max(0, row.feeAmount),
    bankName: row.bankName.trim(),
    accountTitle: row.accountTitle.trim(),
    accountNumber: row.accountNumber.trim(),
    iban: row.iban.trim(),
    bankNote: row.bankNote.trim(),
    paymentWarning: row.paymentWarning.trim() || DEFAULT_PAYMENT_WARNING,
    testWarning: row.testWarning.trim() || DEFAULT_TEST_WARNING,
    dataDisclaimer: row.dataDisclaimer.trim() || DEFAULT_DATA_DISCLAIMER,
    resetEmail: row.resetEmail.trim() || "wideph6@mail.com",
    waitHours: Math.max(0, row.waitHours),
    attemptsPerFee: Math.min(10, Math.max(1, row.attemptsPerFee)),
    shortQuestionCount: Math.min(15, Math.max(1, row.shortQuestionCount)),
    mcqCount: Math.min(15, Math.max(1, row.mcqCount)),
    questionLanguage: isQuestionLanguage(row.questionLanguage) ? row.questionLanguage : "english",
    aiExtraNote: row.aiExtraNote.trim(),
  };
}

// Student ko dikhne wali maloomat (AI note / domain ke baghair).
export function publicAiTestSettings(settings: ResolvedAiTestSettings) {
  return {
    portalTitle: settings.portalTitle,
    feeAmount: settings.feeAmount,
    bankName: settings.bankName,
    accountTitle: settings.accountTitle,
    accountNumber: settings.accountNumber,
    iban: settings.iban,
    bankNote: settings.bankNote,
    paymentWarning: settings.paymentWarning,
    testWarning: settings.testWarning,
    dataDisclaimer: settings.dataDisclaimer,
    resetEmail: settings.resetEmail,
    waitHours: settings.waitHours,
    shortQuestionCount: settings.shortQuestionCount,
    mcqCount: settings.mcqCount,
  };
}

export type PublicAiTestSettings = ReturnType<typeof publicAiTestSettings>;

export async function getResolvedAiTestSettings() {
  return resolveAiTestSettings(await getAiTestSettings());
}
