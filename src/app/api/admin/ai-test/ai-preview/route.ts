import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateTestQuestions, reviewSummary } from "@/lib/ai-test/questions";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";
import { getLevel, parseLevel } from "@/lib/ai-test/levels";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";
import { parseLocale } from "@/lib/ai-test/i18n";
import { TEST_LANGUAGE_TO_QUESTION } from "@/lib/ai-test/texts";
import { getOutline, outlineTopicsForLevel, technologyOutlineKey } from "@/lib/ai-test/outlines";

export const preferredRegion = ["sin1"];
export const maxDuration = 60;

// Admin check: kisi technology + level + zaban (ur / en / ar) ke liye AI kaise sawal banata hai (kuch save nahi hota).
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
    const [settings, level] = await Promise.all([getResolvedAiTestSettings(), getLevel(parseLevel(body.level) ?? 1)]);
    const language = parseLocale(body.language);
    // Asal test jaisa: course outline ho to usi ke level 1…L ke topics se.
    const outlineKey = technologyOutlineKey(technology);
    const outlineEntry = outlineKey ? getOutline(outlineKey) : null;
    const outline = outlineEntry ? outlineTopicsForLevel(outlineEntry, level.level) : undefined;
    const started = Date.now();
    const generated = await generateTestQuestions(
      {
        diplomaName: technology.diplomaType.name,
        technologyName: technology.name,
        topics: outline ? undefined : technology.aiTopics,
        outline,
        language: TEST_LANGUAGE_TO_QUESTION[language],
        level: level.level,
        difficulty: level.difficulty,
        shortCount: level.shortCount,
        mcqCount: level.mcqCount,
        extraNote: settings.aiExtraNote,
      },
      { attempts: 1 }
    );
    return NextResponse.json({
      ...generated,
      reviewText: reviewSummary(generated.review),
      level: level.level,
      levelName: level.name,
      language,
      ms: Date.now() - started,
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("AI")) return jsonError(error.message, 502);
    return serverError(error);
  }
}
