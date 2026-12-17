import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { fetchPrivateSiteSettingsFromDb } from "@/lib/get-site-settings";
import { aiKeyProblem } from "@/lib/ai-test/questions";
import {
  AI_TEST_HOST_TAG,
  AI_TEST_SETTINGS_ID,
  getAiTestSettings,
  normalizeTestDomain,
} from "@/lib/ai-test/settings";
import {
  DEFAULT_DATA_DISCLAIMER,
  DEFAULT_PAYMENT_WARNING,
  DEFAULT_PORTAL_TITLE,
  DEFAULT_TEST_WARNING,
  isQuestionLanguage,
} from "@/lib/ai-test/texts";
import { guardAiTestAdmin, int, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];

async function aiStatus() {
  const site = await fetchPrivateSiteSettingsFromDb();
  return { provider: site.botProvider, model: site.botModel, problem: aiKeyProblem(site) };
}

export async function GET() {
  const { denied } = await guardAiTestAdmin("aiTest:read");
  if (denied) return denied;
  try {
    const [settings, ai] = await Promise.all([getAiTestSettings(), aiStatus()]);
    return NextResponse.json({
      settings,
      defaults: {
        portalTitle: DEFAULT_PORTAL_TITLE,
        paymentWarning: DEFAULT_PAYMENT_WARNING,
        testWarning: DEFAULT_TEST_WARNING,
        dataDisclaimer: DEFAULT_DATA_DISCLAIMER,
      },
      ai,
    });
  } catch (error) {
    return serverError(error);
  }
}

export async function PUT(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const rawDomain = str(body.testDomain, 200);
    const testDomain = normalizeTestDomain(rawDomain);
    if (rawDomain && !testDomain) return jsonError("Domain sahi nahi — misal: test.example.com");
    const language = str(body.questionLanguage, 20);
    const resetEmail = str(body.resetEmail, 160);
    if (resetEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(resetEmail)) {
      return jsonError("Password reset wala email sahi nahi");
    }

    const data = {
      testDomain,
      portalTitle: str(body.portalTitle, 120),
      feeAmount: int(body.feeAmount, 1000, 0, 10_000_000),
      bankName: str(body.bankName, 200),
      accountTitle: str(body.accountTitle, 200),
      accountNumber: str(body.accountNumber, 100),
      iban: str(body.iban, 100),
      bankNote: str(body.bankNote, 2000),
      paymentWarning: str(body.paymentWarning, 3000),
      testWarning: str(body.testWarning, 3000),
      dataDisclaimer: str(body.dataDisclaimer, 3000),
      resetEmail: resetEmail || "wideph6@mail.com",
      waitHours: int(body.waitHours, 48, 0, 1000),
      attemptsPerFee: int(body.attemptsPerFee, 2, 1, 10),
      shortQuestionCount: int(body.shortQuestionCount, 5, 1, 15),
      mcqCount: int(body.mcqCount, 5, 1, 15),
      questionLanguage: isQuestionLanguage(language) ? language : "english",
      aiExtraNote: str(body.aiExtraNote, 2000),
    };
    const settings = await prisma.aiTestSettings.upsert({
      where: { id: AI_TEST_SETTINGS_ID },
      create: { id: AI_TEST_SETTINGS_ID, ...data },
      update: data,
    });
    revalidateTag(AI_TEST_HOST_TAG);
    return NextResponse.json({ settings });
  } catch (error) {
    return serverError(error);
  }
}
