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
  // 1 (sab se aasaan) … 5 (sab se mushkil) + admin ki mushkil wali hidayat.
  level: number;
  difficulty: string;
  shortCount: number;
  mcqCount: number;
  extraNote?: string;
  avoidQuestions?: string[];
};

export type QuestionPart = "short" | "mcq";

export const AI_QUESTION_TIMEOUT_MS = 45_000;
export const AI_QUESTION_BUDGET_MS = 52_000;

export function aiKeyProblem(settings: Pick<SiteSettings, "botApiKey" | "botModel">): string | null {
  if (!settings.botApiKey?.trim()) return "AI key set nahi hai (Admin → Settings → AI bot key)";
  if (!settings.botModel?.trim()) return "AI model set nahi hai (Admin → Settings → AI bot model)";
  return null;
}

const LANGUAGE_RULES: Record<QuestionLanguage, string> = {
  english: "Write every question and option in clear, simple English.",
  urdu: "Write every question and option in Urdu script (اردو). Keep technical terms (for example HTML, CPU, AutoCAD) in English letters.",
  arabic:
    "Write every question and option in clear Modern Standard Arabic (العربية الفصحى) in Arabic script. Keep standard technical terms, abbreviations, units and symbols (for example PLC, AutoCAD, kW, mm) in English letters where that is customary.",
  roman_urdu:
    "Write every question and option in Roman Urdu (Urdu written in English letters). Keep technical terms in English.",
};

const SYSTEM_PROMPT = [
  "You are an experienced examiner for technical and vocational education in Pakistan",
  "(DAE and other diplomas of boards such as PBTE, KPBTE, SBTE and BBISE, and TEVTA / NAVTTC courses).",
  "You write test questions strictly about the given technology, following the Pakistani syllabus",
  "and the terms, units and examples used in Pakistani institutes and workplaces.",
  "You match the requested difficulty level exactly.",
  "Reply with exactly one JSON object and nothing else (no markdown, no comments).",
].join(" ");

// Ek call mein zyada se zyada itne sawal; zyada sawal → kai calls saath saath
// (level 5: 2 short + 4 MCQ calls). DeepSeek ka "sochna" band (callBotJson
// noThinking) — warna 4 mushkil MCQ par bhi 30s+ aur jawab adhoora.
export const QUESTION_BATCH_SIZE = 4;

// count → barabar hisse, misal 15 → [4, 4, 4, 3], 8 → [4, 4].
export function splitBatches(count: number, size = QUESTION_BATCH_SIZE): number[] {
  if (count <= 0) return [];
  const parts = Math.ceil(count / size);
  const base = Math.floor(count / parts);
  const extra = count % parts;
  return Array.from({ length: parts }, (_, index) => base + (index < extra ? 1 : 0));
}

export type QuestionBatch = { index: number; total: number; count: number };

// Ek call ka prompt: ek hissa (short ya MCQ) aur us ka ek group. Group alag
// alag syllabus ke hisson se poochte hain taa ke saath bane sawal na dohrayen.
export function buildQuestionPrompt(request: QuestionRequest, part: QuestionPart, batch?: QuestionBatch) {
  const avoid = (request.avoidQuestions || []).filter(Boolean).slice(0, 60);
  const count = batch?.count ?? (part === "short" ? request.shortCount : request.mcqCount);
  const task =
    part === "short"
      ? [
          `Create exactly ${count} short questions that the student will answer by SPEAKING (about 20-60 seconds each).`,
          "They must not need writing, drawing, code or long calculations; show the level through depth of understanding, reasoning, practical situations and troubleshooting.",
          'For each short question also give "expectedAnswer": 1-3 short sentences of key points for the examiner, in simple English.',
        ]
      : [
          `Create exactly ${count} multiple-choice questions, each with exactly 4 short options and exactly one correct option.`,
          "Cover different sub-topics; never ask two questions about the same point.",
        ];
  if (batch && batch.total > 1) {
    task.push(
      `These questions are group ${batch.index + 1} of ${batch.total} made at the same time. Split the syllabus of this technology into ${batch.total} parts in its usual teaching order and ask ONLY from part ${batch.index + 1}, so that the groups do not overlap.`
    );
  }
  const shape =
    part === "short"
      ? '{"shortQuestions":[{"question":"...","expectedAnswer":"..."}]}'
      : '{"mcqs":[{"question":"...","options":["...","...","...","..."],"correctIndex":0}]}';

  const lines = [
    `Diploma: ${request.diplomaName}`,
    `Technology: ${request.technologyName}`,
    request.topics?.trim() ? `Syllabus / topics to use: ${request.topics.trim()}` : "",
    `Test level: ${request.level} of 5 (1 = easiest, 5 = hardest).`,
    `Difficulty for this level (follow it exactly - not easier, not harder): ${request.difficulty.trim()}`,
    "",
    ...task,
    "Every question must be clearly about this technology and fit the Pakistani syllabus and workplace.",
    LANGUAGE_RULES[request.language],
    // Examiner (admin) English / Urdu parhta hai — Arabic / Urdu test mein bhi key points English mein.
    part === "short" && request.language !== "english"
      ? 'Exception: "expectedAnswer" is only for the examiner, so ALWAYS write "expectedAnswer" in simple English (Latin letters), even though the question itself is in another language.'
      : "",
    request.extraNote?.trim() ? `Extra instruction from the institute: ${request.extraNote.trim()}` : "",
    `Variation code: ${randomInt(100000, 999999)} - use it to choose a different mix of sub-topics each time.`,
    avoid.length > 0
      ? `Do NOT repeat or closely paraphrase any of these earlier questions:\n- ${avoid.join("\n- ")}`
      : "",
    "",
    "JSON shape:",
    shape,
  ];

  return { system: SYSTEM_PROMPT, user: lines.filter((line, index, all) => line || all[index - 1]).join("\n") };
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
  const shortRaw = shortCount > 0 && Array.isArray(data.shortQuestions) ? data.shortQuestions : [];
  const mcqRaw = mcqCount > 0 && Array.isArray(data.mcqs) ? data.mcqs : [];
  const seen = new Set<string>();

  const shortQuestions: ShortQuestion[] = [];
  for (const item of shortRaw) {
    if (shortQuestions.length >= shortCount) break;
    const row = item as { question?: unknown; expectedAnswer?: unknown };
    const question = cleanText(row?.question);
    if (!question || seen.has(question.toLowerCase())) continue;
    seen.add(question.toLowerCase());
    shortQuestions.push({ question, expectedAnswer: cleanText(row?.expectedAnswer, 800) });
  }

  const mcqs: McqQuestion[] = [];
  for (const item of mcqRaw) {
    if (mcqs.length >= mcqCount) break;
    const row = item as { question?: unknown; options?: unknown; correctIndex?: unknown };
    const question = cleanText(row?.question);
    const options = Array.isArray(row?.options) ? row.options.map((option) => cleanText(option, 200)) : [];
    const correctIndex = Number(row?.correctIndex);
    if (!question || seen.has(question.toLowerCase()) || options.length < 2 || options.length > 6) continue;
    if (options.some((option) => !option)) continue;
    if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) continue;
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) continue;
    seen.add(question.toLowerCase());
    mcqs.push(shuffleMcq({ question, options, correctIndex }));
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

  const tries = Math.max(1, options.attempts ?? 2);
  // Kul waqt Vercel function (maxDuration 60s) ke andar: pehli koshish timeout ho
  // jaye to doosri ke liye waqt nahi bachta — client khud dobara bulata hai.
  const deadline = Date.now() + (options.budgetMs ?? AI_QUESTION_BUDGET_MS);
  const timeoutMs = options.timeoutMs ?? AI_QUESTION_TIMEOUT_MS;

  // Ek group (≤ QUESTION_BATCH_SIZE sawal) ki call; fail ho to sirf wahi dobara.
  async function runBatch(part: QuestionPart, batch: QuestionBatch, req: QuestionRequest): Promise<QuestionItem[]> {
    const { system, user } = buildQuestionPrompt(req, part, batch);
    let lastError: unknown = null;
    for (let attempt = 0; attempt < tries; attempt += 1) {
      const remaining = deadline - Date.now();
      if (remaining < 8_000 || (attempt > 0 && remaining < 12_000)) break;
      try {
        const raw = await callBotJson(
          settings,
          system,
          user,
          part === "short" ? '{"shortQuestions"' : '{"mcqs"',
          4000,
          Math.min(timeoutMs, remaining),
          { noThinking: true }
        );
        return part === "short"
          ? parseGeneratedQuestions(raw, batch.count, 0).shortQuestions
          : parseGeneratedQuestions(raw, 0, batch.count).mcqs;
      } catch (error) {
        lastError = error;
      }
    }
    const message = lastError instanceof Error ? lastError.message : String(lastError ?? "waqt khatam");
    throw new Error(`${part === "short" ? "short" : "MCQ"}: ${message.slice(0, 280)}`);
  }

  // Ek hissa: sab groups saath saath → milao (dohraye hue hatao) → kam hon to
  // waqt ho to ek aur call se poore.
  async function runPart(part: QuestionPart, total: number): Promise<QuestionItem[]> {
    const sizes = splitBatches(total);
    const groups = await Promise.all(
      sizes.map((count, index) => runBatch(part, { index, total: sizes.length, count }, request))
    );
    let items = mergeUniqueQuestions(groups, total);
    if (items.length < total && deadline - Date.now() >= 15_000) {
      const extra = await runBatch(
        part,
        { index: 0, total: 1, count: total - items.length },
        { ...request, avoidQuestions: [...(request.avoidQuestions || []), ...items.map((item) => item.question)] }
      );
      items = mergeUniqueQuestions([items, extra], total);
    }
    if (items.length < total) {
      throw new Error(`${part === "short" ? "short" : "MCQ"}: ${items.length}/${total} alag sawal bane`);
    }
    return items;
  }

  try {
    const [shortQuestions, mcqs] = await Promise.all([
      runPart("short", request.shortCount),
      runPart("mcq", request.mcqCount),
    ]);
    return {
      shortQuestions: shortQuestions as ShortQuestion[],
      mcqs: mcqs as McqQuestion[],
      provider: settings.botProvider,
      model: settings.botModel,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`AI sawal tayyar nahi kar saka: ${message.slice(0, 300)}`);
  }
}

type QuestionItem = ShortQuestion | McqQuestion;

function questionKey(question: string) {
  return question
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// Groups ko milao: ek jaisa sawal (chhote / bade huroof, nishanat ke farq ke
// saath bhi) sirf ek dafa, zyada se zyada `limit`.
export function mergeUniqueQuestions<T extends { question: string }>(groups: T[][], limit: number): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const group of groups) {
    for (const item of group) {
      const key = questionKey(item.question);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(item);
      if (out.length >= limit) return out;
    }
  }
  return out;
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
