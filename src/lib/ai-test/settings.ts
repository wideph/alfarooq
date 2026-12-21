import { unstable_cache } from "next/cache";
import type { AiTestSettings } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { pickText, readI18n, type I18nMap } from "@/lib/ai-test/content";
import type { Locale } from "@/lib/ai-test/i18n";
import { DEFAULT_TEXTS, isQuestionLanguage, type QuestionLanguage } from "@/lib/ai-test/texts";

// Settings ke wo texts jin ka tarjuma (en / ar) admin de sakta hai.
export const SETTINGS_I18N_FIELDS = ["portalTitle", "paymentWarning", "testWarning", "dataDisclaimer", "bankNote"] as const;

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

// Admin "Domain check" server se isi domain par request bhejta hai — sirf asal (public) domain naam par:
// IP address (misal 169.254.169.254, "0x7f.0.0.1", "2130706433") ya "localhost" / andar ke naam par nahi (andar ke
// network tak pohanch na ho). Asal domain ka aakhri hissa (.com, .pk) kabhi sirf hindse nahi hota.
export function isPublicDomainName(host: string): boolean {
  if (!host || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) return false;
  const labels = host.split(".");
  if (/^\d+$/.test(labels[labels.length - 1])) return false;
  if (labels.some((label) => /^0x/i.test(label))) return false;
  return !/(^|\.)localhost$/.test(host) && !/\.(local|internal|lan|home)$/.test(host);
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
  questionLanguage: QuestionLanguage;
  aiExtraNote: string;
  i18n: I18nMap;
};

export function resolveAiTestSettings(row: AiTestSettings): ResolvedAiTestSettings {
  return {
    testDomain: normalizeTestDomain(row.testDomain),
    portalTitle: row.portalTitle.trim(),
    feeAmount: Math.max(0, row.feeAmount),
    bankName: row.bankName.trim(),
    accountTitle: row.accountTitle.trim(),
    accountNumber: row.accountNumber.trim(),
    iban: row.iban.trim(),
    bankNote: row.bankNote.trim(),
    paymentWarning: row.paymentWarning.trim(),
    testWarning: row.testWarning.trim(),
    dataDisclaimer: row.dataDisclaimer.trim(),
    resetEmail: row.resetEmail.trim() || "wideph6@mail.com",
    waitHours: Math.max(0, row.waitHours),
    attemptsPerFee: Math.min(10, Math.max(1, row.attemptsPerFee)),
    questionLanguage: isQuestionLanguage(row.questionLanguage) ? row.questionLanguage : "english",
    aiExtraNote: row.aiExtraNote.trim(),
    i18n: readI18n(row.i18n, SETTINGS_I18N_FIELDS),
  };
}

// Student ki zaban mein settings ke texts (tarjuma → asal Urdu → default).
export function localizedSettingsTexts(settings: ResolvedAiTestSettings, locale: Locale) {
  return {
    portalTitle: pickText(settings.portalTitle, settings.i18n, locale, "portalTitle", DEFAULT_TEXTS.portalTitle),
    paymentWarning: pickText(settings.paymentWarning, settings.i18n, locale, "paymentWarning", DEFAULT_TEXTS.paymentWarning),
    testWarning: pickText(settings.testWarning, settings.i18n, locale, "testWarning", DEFAULT_TEXTS.testWarning),
    dataDisclaimer: pickText(settings.dataDisclaimer, settings.i18n, locale, "dataDisclaimer", DEFAULT_TEXTS.dataDisclaimer),
    bankNote: pickText(settings.bankNote, settings.i18n, locale, "bankNote"),
  };
}

// Student ko dikhne wali maloomat (AI note / domain ke baghair), us ki zaban mein.
export function publicAiTestSettings(settings: ResolvedAiTestSettings, locale: Locale) {
  const texts = localizedSettingsTexts(settings, locale);
  return {
    portalTitle: texts.portalTitle,
    feeAmount: settings.feeAmount,
    bankName: settings.bankName,
    accountTitle: settings.accountTitle,
    accountNumber: settings.accountNumber,
    iban: settings.iban,
    bankNote: texts.bankNote,
    paymentWarning: texts.paymentWarning,
    testWarning: texts.testWarning,
    dataDisclaimer: texts.dataDisclaimer,
    resetEmail: settings.resetEmail,
    waitHours: settings.waitHours,
  };
}

export type PublicAiTestSettings = ReturnType<typeof publicAiTestSettings>;

export async function getResolvedAiTestSettings() {
  return resolveAiTestSettings(await getAiTestSettings());
}
