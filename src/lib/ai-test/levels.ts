import type { AiTestLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { pickText, readI18n, type I18nMap } from "@/lib/ai-test/content";
import type { Locale } from "@/lib/ai-test/i18n";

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
  // Naam / wazahat ke tarjume: { en: { name, studentNote }, ar: {...} }.
  i18n: I18nMap;
};

export const LEVEL_I18N_FIELDS = ["name", "studentNote"] as const;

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
    i18n: {
      en: { name: "Level 1 — Beginner", studentNote: "You have done a short course or have just started learning this technology." },
      ar: { name: "المستوى 1 — مبتدئ", studentNote: "أكملت دورة قصيرة أو بدأت تعلّم هذا التخصص حديثًا." },
    },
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
    i18n: {
      en: { name: "Level 2 — Elementary", studentNote: "First year of a diploma (or a one-year certificate / diploma)." },
      ar: { name: "المستوى 2 — أساسي", studentNote: "السنة الأولى من الدبلوم (أو شهادة / دبلوم لمدة سنة)." },
    },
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
    i18n: {
      en: { name: "Level 3 — Intermediate", studentNote: "Second year of a diploma." },
      ar: { name: "المستوى 3 — متوسط", studentNote: "السنة الثانية من الدبلوم." },
    },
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
    i18n: {
      en: { name: "Level 4 — Advanced", studentNote: "Third (final) year of a diploma, or diploma completed." },
      ar: { name: "المستوى 4 — متقدم", studentNote: "السنة الثالثة (الأخيرة) من الدبلوم، أو إتمام الدبلوم." },
    },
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
    i18n: {
      en: { name: "Level 5 — Expert", studentNote: "Several years of practical experience after the diploma, or B.Tech / higher education." },
      ar: { name: "المستوى 5 — خبير", studentNote: "سنوات من الخبرة العملية بعد الدبلوم، أو بكالوريوس التكنولوجيا / تعليم أعلى." },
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

// DB row (ya null) → poori config; khali naam / hidayat par default.
export function resolveLevel(row: Omit<AiTestLevel, "updatedAt"> | null | undefined, level: number): LevelConfig {
  const base = defaultLevel(level);
  if (!row) return { ...base, i18n: { ...base.i18n } };
  const name = row.name.trim() || base.name;
  const studentNote = row.studentNote.trim();
  // Admin ka tarjuma; Urdu text default jaisa ho to default tarjuma bhi chalta hai.
  const saved = readI18n(row.i18n, LEVEL_I18N_FIELDS);
  const i18n: I18nMap = {};
  for (const locale of ["en", "ar"] as const) {
    const fields = {
      name: saved[locale]?.name || (name === base.name ? base.i18n[locale]?.name : undefined),
      studentNote:
        saved[locale]?.studentNote || (studentNote === base.studentNote ? base.i18n[locale]?.studentNote : undefined),
    };
    const clean = Object.fromEntries(Object.entries(fields).filter(([, value]) => value));
    if (Object.keys(clean).length > 0) i18n[locale] = clean;
  }
  if (saved.ur) i18n.ur = saved.ur;
  return {
    level: base.level,
    name,
    studentNote,
    difficulty: row.difficulty.trim() || base.difficulty,
    shortCount: clampCount(row.shortCount, base.shortCount, LEVEL_SHORT_MAX),
    mcqCount: clampCount(row.mcqCount, base.mcqCount, LEVEL_MCQ_MAX),
    isActive: row.isActive,
    i18n,
  };
}

// Level ka naam / wazahat student ki zaban mein.
export function levelText(level: LevelConfig, locale: Locale) {
  return {
    name: pickText(level.name, level.i18n, locale, "name") || level.name,
    studentNote: pickText(level.studentNote, level.i18n, locale, "studentNote"),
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
