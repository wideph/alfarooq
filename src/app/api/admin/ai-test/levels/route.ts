import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEFAULT_LEVELS, LEVEL_MCQ_MAX, LEVEL_SHORT_MAX, getAllLevels } from "@/lib/ai-test/levels";
import { guardAiTestAdmin, serverError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];
export const dynamic = "force-dynamic";

// 5 level (DB + defaults) aur har level par kitne students / tests.
export async function GET() {
  const { denied } = await guardAiTestAdmin("aiTest:read");
  if (denied) return denied;
  try {
    const [levels, students, attempts] = await Promise.all([
      getAllLevels(),
      prisma.aiTestStudent.groupBy({ by: ["level"], _count: { _all: true } }),
      prisma.aiTestAttempt.groupBy({ by: ["level"], _count: { _all: true } }),
    ]);
    const count = (rows: Array<{ level: number | null; _count: { _all: number } }>, level: number) =>
      rows.find((row) => row.level === level)?._count._all ?? 0;
    return NextResponse.json({
      levels: levels.map((item) => ({
        ...item,
        students: count(students, item.level),
        attempts: count(attempts, item.level),
      })),
      defaults: DEFAULT_LEVELS,
      limits: { shortMax: LEVEL_SHORT_MAX, mcqMax: LEVEL_MCQ_MAX },
    });
  } catch (error) {
    return serverError(error);
  }
}
