import type { AiTestLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { pickText, readI18n, type I18nMap } from "@/lib/ai-test/content";
import type { Locale } from "@/lib/ai-test/i18n";

// Test ke 5 level: 1 = sab se aasaan (sab se kam sawal) … 5 = sab se mushkil
// (sab se zyada sawal). Admin har level ka naam, AI ke liye mushkil ki hidayat aur
// sawalon ki tadaad badal sakta hai (Levels tab). DB mein row na ho ya field khali
// ho to yahi defaults.
// Level ke neeche wali wazahati line ("شارٹ کورس کیا ہے…") owner ke kehne par har jagah se
// hata di gayi (2026-12-20) — DB ka column `studentNote` reh gaya, ab istemal nahi hota.

export const LEVEL_NUMBERS = [1, 2, 3, 4, 5] as const;
export const LEVEL_SHORT_MAX = 10;
export const LEVEL_MCQ_MAX = 20;

export type LevelConfig = {
  level: number;
  name: string;
  difficulty: string;
  shortCount: number;
  mcqCount: number;
  isActive: boolean;
  // Naam ke tarjume: { en: { name }, ar: { name } }.
  i18n: I18nMap;
};

export const LEVEL_I18N_FIELDS = ["name"] as const;

export const DEFAULT_LEVELS: LevelConfig[] = [
  {
    level: 1,
    name: "لیول 1 — ابتدائی",
    difficulty:
      "Very easy (beginner). Basic definitions, names and uses of common tools, parts and terms. The level of a learner in a 3-6 month TEVTA / NAVTTC short course in Pakistan. No calculations.",
    shortCount: 3,
    mcqCount: 5,
    isActive: true,
    i18n: {
      en: { name: "Level 1 — Beginner" },
      ar: { name: "المستوى 1 — مبتدئ" },
    },
  },
  {
    level: 2,
    name: "لیول 2 — آسان",
    difficulty:
      "Easy. Fundamentals from the first-year syllabus of a Pakistani diploma (DAE and board syllabus of PBTE, KPBTE, SBTE etc.): basic concepts, units, simple working principles, basic safety. At most a one-step calculation.",
    shortCount: 4,
    mcqCount: 7,
    isActive: true,
    i18n: {
      en: { name: "Level 2 — Elementary" },
      ar: { name: "المستوى 2 — أساسي" },
    },
  },
  {
    level: 3,
    name: "لیول 3 — درمیانہ",
    difficulty:
      "Medium. Second-year DAE / diploma level in Pakistan: working principles, standard procedures, formulas with simple calculations, common faults and their causes, reading specifications.",
    shortCount: 5,
    mcqCount: 10,
    isActive: true,
    i18n: {
      en: { name: "Level 3 — Intermediate" },
      ar: { name: "المستوى 3 — متوسط" },
    },
  },
  {
    level: 4,
    name: "لیول 4 — مشکل",
    difficulty:
      "Hard. Final-year / completed DAE diploma level in Pakistan: applied problems, multi-step calculations, troubleshooting, choosing the right method, material or component, and the standards and safety rules used in Pakistani industry.",
    shortCount: 6,
    mcqCount: 13,
    isActive: true,
    i18n: {
      en: { name: "Level 4 — Advanced" },
      ar: { name: "المستوى 4 — متقدم" },
    },
  },
  {
    level: 5,
    name: "لیول 5 — ماہر",
    difficulty:
      "Very hard (expert). Experienced professional / B.Tech (Pakistan) level: complex real workplace scenarios, analysis and reasoning, advanced troubleshooting, design and planning decisions. Wrong MCQ options must be close to the right one and believable.",
    shortCount: 8,
    mcqCount: 15,
    isActive: true,
    i18n: {
      en: { name: "Level 5 — Expert" },
      ar: { name: "المستوى 5 — خبير" },
    },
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

// DB row ke wo hisse jo istemal hote hain (`studentNote` column ab nahi parha jata).
export type LevelRow = Pick<AiTestLevel, "name" | "difficulty" | "shortCount" | "mcqCount" | "isActive" | "i18n">;

// DB row (ya null) → poori config; khali naam / hidayat par default.
export function resolveLevel(row: LevelRow | null | undefined, level: number): LevelConfig {
  const base = defaultLevel(level);
  if (!row) return { ...base, i18n: { ...base.i18n } };
  const name = row.name.trim() || base.name;
  // Admin ka tarjuma; Urdu naam default jaisa ho to default tarjuma bhi chalta hai.
  const saved = readI18n(row.i18n, LEVEL_I18N_FIELDS);
  const i18n: I18nMap = {};
  for (const locale of ["en", "ar"] as const) {
    const translated = saved[locale]?.name || (name === base.name ? base.i18n[locale]?.name : undefined);
    if (translated) i18n[locale] = { name: translated };
  }
  if (saved.ur) i18n.ur = saved.ur;
  return {
    level: base.level,
    name,
    difficulty: row.difficulty.trim() || base.difficulty,
    shortCount: clampCount(row.shortCount, base.shortCount, LEVEL_SHORT_MAX),
    mcqCount: clampCount(row.mcqCount, base.mcqCount, LEVEL_MCQ_MAX),
    isActive: row.isActive,
    i18n,
  };
}

// Level ka naam student ki zaban mein.
export function levelText(level: LevelConfig, locale: Locale) {
  return { name: pickText(level.name, level.i18n, locale, "name") || level.name };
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

// Student ko: sirf chalu level, AI wali hidayat ke baghair, us ki zaban mein.
export function publicLevels(levels: LevelConfig[], locale: Locale) {
  return levels
    .filter((item) => item.isActive)
    .map((item) => ({
      level: item.level,
      ...levelText(item, locale),
      shortCount: item.shortCount,
      mcqCount: item.mcqCount,
    }));
}

// Certificate snapshot ke liye teeno zabanon mein level ka naam.
export function levelNames(level: LevelConfig) {
  return {
    ur: levelText(level, "ur").name,
    en: levelText(level, "en").name,
    ar: levelText(level, "ar").name,
  };
}

export type PublicLevel = ReturnType<typeof publicLevels>[number];
