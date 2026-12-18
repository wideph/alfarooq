import type { AiTestLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// Test ke 5 level: 1 = sab se aasaan (sab se kam sawal) … 5 = sab se mushkil
// (sab se zyada sawal). Admin har level ka naam, student ke liye wazahat, AI ke
// liye mushkil ki hidayat aur sawalon ki tadaad badal sakta hai (Levels tab).
// DB mein row na ho ya field khali ho to yahi defaults.

export const LEVEL_NUMBERS = [1, 2, 3, 4, 5] as const;
export const LEVEL_SHORT_MAX = 10;
export const LEVEL_MCQ_MAX = 20;

export type LevelConfig = {
  level: number;
  name: string;
  studentNote: string;
  difficulty: string;
  shortCount: number;
  mcqCount: number;
  isActive: boolean;
};

export const DEFAULT_LEVELS: LevelConfig[] = [
  {
    level: 1,
    name: "لیول 1 — ابتدائی",
    studentNote: "شارٹ کورس کیا ہے یا یہ ٹیکنالوجی ابھی سیکھنا شروع کی ہے۔",
    difficulty:
      "Very easy (beginner). Basic definitions, names and uses of common tools, parts and terms. The level of a learner in a 3-6 month TEVTA / NAVTTC short course in Pakistan. No calculations.",
    shortCount: 3,
    mcqCount: 5,
    isActive: true,
  },
  {
    level: 2,
    name: "لیول 2 — آسان",
    studentNote: "ڈپلومہ کا پہلا سال (یا ایک سالہ سرٹیفکیٹ / ڈپلومہ)۔",
    difficulty:
      "Easy. Fundamentals from the first-year syllabus of a Pakistani diploma (DAE and board syllabus of PBTE, KPBTE, SBTE etc.): basic concepts, units, simple working principles, basic safety. At most a one-step calculation.",
    shortCount: 4,
    mcqCount: 7,
    isActive: true,
  },
  {
    level: 3,
    name: "لیول 3 — درمیانہ",
    studentNote: "ڈپلومہ کا دوسرا سال۔",
    difficulty:
      "Medium. Second-year DAE / diploma level in Pakistan: working principles, standard procedures, formulas with simple calculations, common faults and their causes, reading specifications.",
    shortCount: 5,
    mcqCount: 10,
    isActive: true,
  },
  {
    level: 4,
    name: "لیول 4 — مشکل",
    studentNote: "ڈپلومہ کا تیسرا (آخری) سال یا ڈپلومہ مکمل۔",
    difficulty:
      "Hard. Final-year / completed DAE diploma level in Pakistan: applied problems, multi-step calculations, troubleshooting, choosing the right method, material or component, and the standards and safety rules used in Pakistani industry.",
    shortCount: 6,
    mcqCount: 13,
    isActive: true,
  },
  {
    level: 5,
    name: "لیول 5 — ماہر",
    studentNote: "ڈپلومہ کے بعد کئی سال کا عملی تجربہ یا B.Tech / مزید تعلیم۔",
    difficulty:
      "Very hard (expert). Experienced professional / B.Tech (Pakistan) level: complex real workplace scenarios, analysis and reasoning, advanced troubleshooting, design and planning decisions. Wrong MCQ options must be close to the right one and believable.",
    shortCount: 8,
    mcqCount: 15,
    isActive: true,
  },
];

export function parseLevel(value: unknown): number | null {
  const level = Number(value);
  return Number.isInteger(level) && level >= 1 && level <= LEVEL_NUMBERS.length ? level : null;
}

export function defaultLevel(level: number): LevelConfig {
  return DEFAULT_LEVELS[Math.min(DEFAULT_LEVELS.length, Math.max(1, level)) - 1];
}

function clampCount(value: number, fallback: number, max: number) {
  return Number.isInteger(value) && value >= 1 ? Math.min(max, value) : fallback;
}

// DB row (ya null) → poori config; khali naam / hidayat par default.
export function resolveLevel(row: Omit<AiTestLevel, "updatedAt"> | null | undefined, level: number): LevelConfig {
  const base = defaultLevel(level);
  if (!row) return { ...base };
  return {
    level: base.level,
    name: row.name.trim() || base.name,
    studentNote: row.studentNote.trim(),
    difficulty: row.difficulty.trim() || base.difficulty,
    shortCount: clampCount(row.shortCount, base.shortCount, LEVEL_SHORT_MAX),
    mcqCount: clampCount(row.mcqCount, base.mcqCount, LEVEL_MCQ_MAX),
    isActive: row.isActive,
  };
}

export async function getAllLevels(): Promise<LevelConfig[]> {
  const rows = await prisma.aiTestLevel.findMany();
  return LEVEL_NUMBERS.map((level) =>
    resolveLevel(
      rows.find((row) => row.level === level),
      level
    )
  );
}

export async function getLevel(level: number): Promise<LevelConfig> {
  return resolveLevel(await prisma.aiTestLevel.findUnique({ where: { level } }), level);
}

// Student ko: sirf chalu level, AI wali hidayat ke baghair.
export function publicLevels(levels: LevelConfig[]) {
  return levels
    .filter((item) => item.isActive)
    .map((item) => ({
      level: item.level,
      name: item.name,
      studentNote: item.studentNote,
      shortCount: item.shortCount,
      mcqCount: item.mcqCount,
    }));
}

export type PublicLevel = ReturnType<typeof publicLevels>[number];
