import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { mergeI18n } from "@/lib/ai-test/content";
import {
  LEVEL_I18N_FIELDS,
  LEVEL_MCQ_MAX,
  LEVEL_SHORT_MAX,
  defaultLevel,
  getAllLevels,
  getLevel,
  parseLevel,
} from "@/lib/ai-test/levels";
import { guardAiTestAdmin, int, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];

const FIELDS = ["name", "studentNote", "difficulty", "shortCount", "mcqCount"] as const;

// Ek level save. { reset: true } → default; sirf { isActive } → baqi kuch nahi
// badalta. Naam / AI hidayat khali = default. i18n = { en: { name, studentNote }, ar: {...} }.
export async function PATCH(request: Request, { params }: { params: Promise<{ level: string }> }) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const level = parseLevel((await params).level);
    if (!level) return jsonError("Level 1 se 5 tak", 404);
    const body = await readJson(request);
    const base = defaultLevel(level);
    const current = await getLevel(level);

    const row = await prisma.aiTestLevel.findUnique({ where: { level }, select: { i18n: true } });
    let fields: {
      name?: string;
      studentNote?: string;
      difficulty?: string;
      shortCount?: number;
      mcqCount?: number;
      i18n?: Prisma.InputJsonValue;
    } = {};
    if (body.reset) {
      fields = {
        name: base.name,
        studentNote: base.studentNote,
        difficulty: base.difficulty,
        shortCount: base.shortCount,
        mcqCount: base.mcqCount,
        // Default naam par default tarjume khud lagte hain (levels.ts resolveLevel).
        i18n: {},
      };
    } else if (FIELDS.some((key) => body[key] !== undefined)) {
      fields = {
        name: str(body.name, 80) || base.name,
        studentNote: str(body.studentNote, 300),
        difficulty: str(body.difficulty, 2000) || base.difficulty,
        shortCount: int(body.shortCount, current.shortCount, 1, LEVEL_SHORT_MAX),
        mcqCount: int(body.mcqCount, current.mcqCount, 1, LEVEL_MCQ_MAX),
      };
    }
    if (!body.reset && body.i18n !== undefined) {
      fields.i18n = mergeI18n(row?.i18n, body.i18n, LEVEL_I18N_FIELDS);
    }
    const isActive = body.isActive === undefined ? undefined : Boolean(body.isActive);

    if (isActive === false) {
      const others = (await getAllLevels()).filter((item) => item.isActive && item.level !== level);
      if (others.length === 0) return jsonError("Kam az kam ek level chalu rehna zaroori hai");
    }

    // Row na ho (migration ke baghair) to maujooda config se banao.
    await prisma.aiTestLevel.upsert({
      where: { level },
      create: {
        level,
        name: current.name,
        studentNote: current.studentNote,
        difficulty: current.difficulty,
        shortCount: current.shortCount,
        mcqCount: current.mcqCount,
        ...fields,
        isActive: isActive ?? current.isActive,
      },
      update: { ...fields, ...(isActive === undefined ? {} : { isActive }) },
    });
    return NextResponse.json({ level: await getLevel(level) });
  } catch (error) {
    return serverError(error);
  }
}
