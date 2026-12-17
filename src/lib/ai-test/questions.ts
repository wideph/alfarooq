import { randomInt } from "crypto";
import type { SiteSettings } from "@prisma/client";
import { callBotJson } from "@/lib/bot-ai";
import { fetchPrivateSiteSettingsFromDb } from "@/lib/get-site-settings";
import type { QuestionLanguage } from "@/lib/ai-test/texts";

// AI se test ke sawal — website bot wali maujooda AI key / provider / model
// (SiteSettings.botProvider / botModel / botApiKey) hi istemal hoti hai.

export type ShortQuestion = { question: string; expectedAnswer: string };
export type McqQuestion = { question: string; options: string[]; correctIndex: number };

export type GeneratedQuestions = {
  shortQuestions: ShortQuestion[];
  mcqs: McqQuestion[];
  provider: string;
  model: string;
};

export type QuestionRequest = {
  diplomaName: string;
  technologyName: string;
  topics?: string;
  language: QuestionLanguage;
  shortCount: number;
  mcqCount: number;
  extraNote?: string;
  avoidQuestions?: string[];
};

export const AI_QUESTION_TIMEOUT_MS = 45_000;
export const AI_QUESTION_BUDGET_MS = 52_000;

export function aiKeyProblem(settings: Pick<SiteSettings, "botApiKey" | "botModel">): string | null {
  if (!settings.botApiKey?.trim()) return "AI key set nahi hai (Admin → Settings → AI bot key)";
  if (!settings.botModel?.trim()) return "AI model set nahi hai (Admin → Settings → AI bot model)";
  return null;
}

const LANGUAGE_RULES: Record<QuestionLanguage, string> = {
  english: "Write every question and option in simple, easy English.",
  urdu: "Write every question and option in Urdu script (اردو). Keep technical terms (for example HTML, CPU, AutoCAD) in English letters.",
  roman_urdu:
    "Write every question and option in Roman Urdu (Urdu written in English letters). Keep technical terms in English.",
};

export function buildQuestionPrompt(request: QuestionRequest) {
  const system = [
    "You are an examiner for Pakistani technical diploma students.",
    "You create EASY, beginner-level test questions strictly about the given technology.",
    "Reply with exactly one JSON object and nothing else (no markdown, no comments).",
  ].join(" ");

  const avoid = (request.avoidQuestions || []).filter(Boolean).slice(0, 40);
  const lines = [
    `Diploma: ${request.diplomaName}`,
    `Technology: ${request.technologyName}`,
    request.topics?.trim() ? `Syllabus / topics to use: ${request.topics.trim()}` : "",
    "",
    "Create:",
    `1. Exactly ${request.shortCount} short questions that a student can answer VERBALLY in 1-3 sentences (basic concepts, definitions, uses, simple practical knowledge). No calculations, no code writing, no diagrams.`,
    `2. Exactly ${request.mcqCount} multiple-choice questions, each with exactly 4 short options and exactly one correct option.`,
    "Difficulty: easy (beginner level). Every question must be clearly about this technology.",
    LANGUAGE_RULES[request.language],
    'For each short question also give "expectedAnswer": 1-2 short sentences of key points for the examiner, in simple English.',
    request.extraNote?.trim() ? `Extra instruction from the institute: ${request.extraNote.trim()}` : "",
    `Variation code: ${randomInt(100000, 999999)} — use it to choose a different mix of sub-topics each time.`,
    avoid.length > 0
      ? `Do NOT repeat or closely paraphrase any of these earlier questions:\n- ${avoid.join("\n- ")}`
      : "",
    "",
    "JSON shape:",
    '{"shortQuestions":[{"question":"...","expectedAnswer":"..."}],"mcqs":[{"question":"...","options":["...","...","...","..."],"correctIndex":0}]}',
  ];

  return { system, user: lines.filter((line, index, all) => line || all[index - 1]).join("\n") };
}

function cleanText(value: unknown, max = 600): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function extractJsonObject(raw: string): unknown {
  const text = raw.replace(/```(?:json)?/gi, "").trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("AI ka jawab JSON nahi tha");
  return JSON.parse(text.slice(start, end + 1));
}

// Options ko random tarteeb mein (AI aksar pehla option sahih rakhta hai).
export function shuffleMcq(mcq: McqQuestion, pick: (max: number) => number = randomInt): McqQuestion {
  const order = mcq.options.map((_, index) => index);
  for (let index = order.length - 1; index > 0; index -= 1) {
    const swap = pick(index + 1);
    [order[index], order[swap]] = [order[swap], order[index]];
  }
  return {
    question: mcq.question,
    options: order.map((original) => mcq.options[original]),
    correctIndex: order.indexOf(mcq.correctIndex),
  };
}

// AI ka kacha jawab → saaf sawal. Kam sawal hon to error (dobara koshish).
export function parseGeneratedQuestions(
  raw: string,
  shortCount: number,
  mcqCount: number
): { shortQuestions: ShortQuestion[]; mcqs: McqQuestion[] } {
  const data = extractJsonObject(raw) as { shortQuestions?: unknown; mcqs?: unknown };
  const shortRaw = Array.isArray(data.shortQuestions) ? data.shortQuestions : [];
  const mcqRaw = Array.isArray(data.mcqs) ? data.mcqs : [];

  const shortQuestions: ShortQuestion[] = [];
  for (const item of shortRaw) {
    const row = item as { question?: unknown; expectedAnswer?: unknown };
    const question = cleanText(row?.question);
    if (!question) continue;
    shortQuestions.push({ question, expectedAnswer: cleanText(row?.expectedAnswer, 800) });
    if (shortQuestions.length === shortCount) break;
  }

  const mcqs: McqQuestion[] = [];
  for (const item of mcqRaw) {
    const row = item as { question?: unknown; options?: unknown; correctIndex?: unknown };
    const question = cleanText(row?.question);
    const options = Array.isArray(row?.options) ? row.options.map((option) => cleanText(option, 200)) : [];
    const correctIndex = Number(row?.correctIndex);
    if (!question || options.length < 2 || options.length > 6) continue;
    if (options.some((option) => !option)) continue;
    if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) continue;
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) continue;
    mcqs.push(shuffleMcq({ question, options, correctIndex }));
    if (mcqs.length === mcqCount) break;
  }

  if (shortQuestions.length < shortCount || mcqs.length < mcqCount) {
    throw new Error(
      `AI ne poore sawal nahi diye (short ${shortQuestions.length}/${shortCount}, MCQ ${mcqs.length}/${mcqCount})`
    );
  }
  return { shortQuestions, mcqs };
}

export async function generateTestQuestions(
  request: QuestionRequest,
  options: { settings?: SiteSettings; attempts?: number; timeoutMs?: number; budgetMs?: number } = {}
): Promise<GeneratedQuestions> {
  const settings = options.settings || (await fetchPrivateSiteSettingsFromDb());
  const problem = aiKeyProblem(settings);
  if (problem) throw new Error(problem);

  const { system, user } = buildQuestionPrompt(request);
  const tries = Math.max(1, options.attempts ?? 2);
  // Kul waqt Vercel function (maxDuration 60s) ke andar: pehli koshish timeout ho
  // jaye to doosri ke liye waqt nahi bachta — client khud dobara bulata hai.
  const deadline = Date.now() + (options.budgetMs ?? AI_QUESTION_BUDGET_MS);
  let lastError: unknown = null;
  for (let attempt = 0; attempt < tries; attempt += 1) {
    const remaining = deadline - Date.now();
    if (attempt > 0 && remaining < 12_000) break;
    try {
      const raw = await callBotJson(
        settings,
        system,
        user,
        '{"shortQuestions"',
        4000,
        Math.min(options.timeoutMs ?? AI_QUESTION_TIMEOUT_MS, remaining)
      );
      const parsed = parseGeneratedQuestions(raw, request.shortCount, request.mcqCount);
      return { ...parsed, provider: settings.botProvider, model: settings.botModel };
    } catch (error) {
      lastError = error;
    }
  }
  const message = lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`AI sawal tayyar nahi kar saka: ${message.slice(0, 300)}`);
}

// Purane attempts ke sawal (dobara na aayen).
export function questionTexts(shortQuestions: unknown, mcqs: unknown): string[] {
  const texts: string[] = [];
  for (const list of [shortQuestions, mcqs]) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const question = cleanText((item as { question?: unknown })?.question, 200);
      if (question) texts.push(question);
    }
  }
  return texts;
}
