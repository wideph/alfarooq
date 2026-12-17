import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateTestQuestions } from "@/lib/ai-test/questions";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];
export const maxDuration = 60;

// Admin check: kisi technology ke liye AI kaise sawal banata hai (kuch save nahi hota).
export async function POST(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const technology = await prisma.aiTestTechnology.findUnique({
      where: { id: str(body.technologyId, 60) },
      include: { diplomaType: true },
    });
    if (!technology) return jsonError("Technology chunein");
    const settings = await getResolvedAiTestSettings();
    const started = Date.now();
    const generated = await generateTestQuestions(
      {
        diplomaName: technology.diplomaType.name,
        technologyName: technology.name,
        topics: technology.aiTopics,
        language: settings.questionLanguage,
        shortCount: settings.shortQuestionCount,
        mcqCount: settings.mcqCount,
        extraNote: settings.aiExtraNote,
      },
      { attempts: 1 }
    );
    return NextResponse.json({ ...generated, ms: Date.now() - started });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("AI")) return jsonError(error.message, 502);
    return serverError(error);
  }
}
