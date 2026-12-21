import { randomInt } from "crypto";
import type { SiteSettings } from "@prisma/client";
import { callBotJson } from "@/lib/bot-ai";
import { fetchPrivateSiteSettingsFromDb } from "@/lib/get-site-settings";
import type { QuestionLanguage } from "@/lib/ai-test/texts";
import type { Locale } from "@/lib/ai-test/i18n";
import { createTopicDealer, outlineSummary, type OutlineTopics, type TopicDealer } from "@/lib/ai-test/outlines";

// AI se test ke sawal — website bot wali maujooda AI key / provider / model
// (SiteSettings.botProvider / botModel / botApiKey) hi istemal hoti hai.

// `tr`: test ke dauran student ne zaban badli to us zaban ka tarjuma (ek dafa AI se, phir isi attempt mein mehfooz).
export type ShortQuestion = { question: string; expectedAnswer: string; tr?: Partial<Record<Locale, string>> };
export type McqQuestion = {
  question: string;
  options: string[];
  correctIndex: number;
  tr?: Partial<Record<Locale, { question: string; options: string[] }>>;
};

export type GeneratedQuestions = {
  shortQuestions: ShortQuestion[];
  mcqs: McqQuestion[];
  provider: string;
  model: string;
  // Sawal banne ke baad AI (chief examiner) ka jaiza — kya check hua, kya badla.
  review: QuestionReview;
};

export type QuestionReview = {
  checked: number;
  rejected: number;
  replaced: number;
  // "" = jaiza hua; warna wajah ke jaiza kyun nahi ho saka (sawal phir bhi diye jate hain).
  skipped: string;
  notes: Array<{ part: QuestionPart; question: string; reason: string }>;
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
  // Pichle sawal jo dohraye na jayein (prompt mein "ye na dohrao" + server par lafz ba lafz wapas aaye to nikaal do).
  avoidQuestions?: string[];
  // Sirf isi student ke apne pichle sawal — jaiza (review) ko sirf yehi bheje jate hain. Na ho to avoidQuestions.
  ownQuestions?: string[];
  // Technology ka course outline (level 1…L ke topics, English) — ho to har sawal isi ke ek random topic par.
  outline?: OutlineTopics;
};

export type QuestionPart = "short" | "mcq";

export const AI_QUESTION_TIMEOUT_MS = 45_000;
export const AI_QUESTION_BUDGET_MS = 52_000;
// Har group se kitne faltu sawal (dohraye hue nikalne ke baad bhi tadaad poori rahe).
export const BATCH_SPARE = 1;

export function aiKeyProblem(settings: Pick<SiteSettings, "botApiKey" | "botModel">): string | null {
  if (!settings.botApiKey?.trim()) return "AI key set nahi hai (Admin → Settings → AI bot key)";
  if (!settings.botModel?.trim()) return "AI model set nahi hai (Admin → Settings → AI bot model)";
  return null;
}

export const LANGUAGE_RULES: Record<QuestionLanguage, string> = {
  english: "Write every question and option in clear, simple English.",
  urdu: "Write every question and option in Urdu script (اردو). Keep technical terms (for example HTML, CPU, AutoCAD) in English letters.",
  arabic:
    "Write every question and option in clear Modern Standard Arabic (العربية الفصحى) in Arabic script. Keep standard technical terms, abbreviations, units and symbols (for example PLC, AutoCAD, kW, mm) in English letters where that is customary.",
  roman_urdu:
    "Write every question and option in Roman Urdu (Urdu written in English letters). Keep technical terms in English.",
};

const SYSTEM_PROMPT = [
  "You are a senior paper-setter for technical, vocational and medical / allied-health education in Pakistan",
  "(DAE and other diplomas of boards such as PBTE, KPBTE, SBTE and BBISE; TEVTA / NAVTTC courses; and medical,",
  "nursing, pharmacy and paramedical courses of bodies such as the provincial Medical Faculties and councils).",
  "You take every question ONLY from what is taught in Pakistan for the given technology:",
  "the official board / TEVTA / NAVTTC / medical-faculty curriculum, the textbooks and practical manuals used in",
  "Pakistani institutes, and the practice of Pakistani workplaces. You use the terms, units, standards and",
  "examples common in Pakistan and you never invent facts.",
  "You match the requested difficulty level exactly, and every paper you set is different from every other paper.",
  "Reply with exactly one JSON object and nothing else (no markdown, no comments).",
].join(" ");

// Har paper / group ko syllabus ke alag pehlu — do paper ek jaise na banein.
export const FOCUS_ANGLES = [
  "using basic terms correctly in a real situation",
  "working principles",
  "tools, instruments and equipment",
  "materials and their properties",
  "units, formulas and calculations",
  "standard procedures and workshop practice",
  "safety rules",
  "faults, their causes and remedies",
  "maintenance and inspection",
  "symbols, drawings and specifications",
  "measurement and testing",
  "practical situations at a Pakistani workplace",
];

function pickFocus(pick: (max: number) => number, count = 3): string[] {
  const pool = [...FOCUS_ANGLES];
  const chosen: string[] = [];
  while (chosen.length < count && pool.length > 0) chosen.push(pool.splice(pick(pool.length), 1)[0]);
  return chosen;
}

// Sakht qaide (har sawal par lagu) — jaiza lene wala AI bhi inhi par parakhta hai.
function questionRules(part: QuestionPart): string[] {
  return [
    "Rules (every question must obey all of them):",
    "1. Source: the question must come from the Pakistani curriculum of this technology (board / TEVTA / NAVTTC / medical-faculty syllabus, textbooks and practical work used in Pakistan). Nothing that is taught or used only in another country.",
    "2. Correct and definite: it tests one clear point, is complete in itself, and has one definite answer that Pakistani teachers of this technology accept. No opinions, tricks, riddles or made-up facts.",
    "3. Self-contained: never refer to a figure, table, diagram, list or another question.",
    part === "short"
      ? "4. Answerable by speaking in 20-60 seconds, without writing, drawing or long calculation."
      : "4. Exactly 4 options and exactly ONE correct. The three wrong options are clearly wrong to a competent person yet believable. Never use 'all of the above' or 'none of the above'; keep the options similar in length and do not hint at the answer.",
    "5. Variety: every question is about a different sub-topic of the syllabus.",
    "6. New paper: do not reuse or reword any earlier question listed below; a candidate must never see the same question twice and two candidates must not get the same paper.",
    "7. Understanding, not rote memory (ratta): the candidate must APPLY the knowledge — a realistic situation at a Pakistani workshop, site, factory, clinic, lab or office; a 'why' or 'what will happen if'; what is wrong and what should be done next; choosing the right method, tool, material or value; reading a result; or a short calculation. NEVER ask for a bare definition, a list, the full form of an abbreviation, a date, an inventor's name or a textbook sentence that someone who only memorised the book could answer.",
    part === "mcq"
      ? "8. The wrong options must be the believable mistakes of a person who memorised without understanding (common misconceptions, wrong order of steps, a value with the wrong unit), never silly or obviously false."
      : "8. The expected answer must show understanding (the reason / the decision), not a memorised sentence.",
  ];
}

// Level ke hisaab se sochne ki gehrai (har level pichle se mushkil) — admin ki mushkil wali hidayat ke ilawa.
export const LEVEL_THINKING: Record<number, string> = {
  1: "Depth for level 1: one basic idea used in a simple, everyday work situation (which tool / what to do first / what is unsafe here). No calculation.",
  2: "Depth for level 2: one idea plus its reason, or a one-step calculation, in a realistic job situation.",
  3: "Depth for level 3: combine two ideas — a standard procedure, a calculation of two or three steps, or finding the likely cause of a common fault from its symptoms.",
  4: "Depth for level 4: multi-step reasoning — troubleshooting from several symptoms, choosing and justifying a method / material / component, checking work against a standard or a safety rule.",
  5: "Depth for level 5: a complex workplace scenario with several factors and constraints — analysis, the best decision among close alternatives, planning or supervising the job, preventing the problem from happening again.",
};

// Ek call mein zyada se zyada itne sawal; zyada sawal → kai calls saath saath
// (level 5: 2 short + 4 MCQ calls). DeepSeek ka "sochna" band (callBotJson
// noThinking) — warna 4 mushkil MCQ par bhi 30s+ aur jawab adhoora.
export const QUESTION_BATCH_SIZE = 4;
// Pichle sawal (isi student ke + isi technology ke haliya papers) jo prompt mein "ye na dohrao" ke tor par jate hain.
export const MAX_AVOID_QUESTIONS = 90;
// Doosre students ke haliya papers se zyada se zyada itne sawal (sirf isi technology + level + zaban ke) — har call
// mein yehi list jati hai, is liye chhoti rakhi (pehle 90 tak bharti thi = input tokens ka bara hissa).
export const OTHER_AVOID_QUESTIONS = 30;

// "Ye na dohrao" list: student ke apne sawal pehle (kabhi dobara na aayein — sab levels / zabanon ke), phir doosron ke
// (hadd OTHER_AVOID_QUESTIONS), kul hadd MAX_AVOID_QUESTIONS. `ownQuestions` alag — jaiza sirf unhi ko dekhta hai.
export function buildAvoidList(own: string[], others: string[]): { avoidQuestions: string[]; ownQuestions: string[] } {
  const ownQuestions = [...new Set(own.filter(Boolean))].slice(0, MAX_AVOID_QUESTIONS);
  const taken = new Set(ownQuestions);
  const room = Math.max(0, Math.min(OTHER_AVOID_QUESTIONS, MAX_AVOID_QUESTIONS - ownQuestions.length));
  const fromOthers = [...new Set(others.filter((question) => question && !taken.has(question)))].slice(0, room);
  return { avoidQuestions: [...ownQuestions, ...fromOthers], ownQuestions };
}

// count → barabar hisse, misal 15 → [4, 4, 4, 3], 8 → [4, 4].
export function splitBatches(count: number, size = QUESTION_BATCH_SIZE): number[] {
  if (count <= 0) return [];
  const parts = Math.ceil(count / size);
  const base = Math.floor(count / parts);
  const extra = count % parts;
  return Array.from({ length: parts }, (_, index) => base + (index < extra ? 1 : 0));
}

// `topics`: course outline ke topics (har sawal ke liye ek, isi tarteeb mein) — server random baant-ta hai.
// `inPaper`: isi paper ke pehle se bane sawal (top-up / badle hue sawal ki call) — "ye bhi na dohrao", pichli list
// ke baad (taake pichli list wala hissa cache se aaye aur hadd 90 mein kat na jaye).
export type QuestionBatch = { index: number; total: number; count: number; topics?: string[]; inPaper?: string[] };

// Ek call ka prompt: ek hissa (short ya MCQ) aur us ka ek group. Group alag
// alag syllabus ke hisson se poochte hain taa ke saath bane sawal na dohrayen.
export function buildQuestionPrompt(
  request: QuestionRequest,
  part: QuestionPart,
  batch?: QuestionBatch,
  pick: (max: number) => number = randomInt
) {
  const avoid = (request.avoidQuestions || []).filter(Boolean).slice(0, MAX_AVOID_QUESTIONS);
  const inPaper = (batch?.inPaper || []).filter(Boolean);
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
  const topics = (batch?.topics || []).filter(Boolean);
  if (topics.length > 0) {
    // Course outline: har sawal ek diye gaye topic par (server ne random chune) — test hamesha outline ke andar.
    task.push(
      `COURSE OUTLINE: the test must come ONLY from the official course outline of this technology. Base the questions on these outline topics, one question per topic, in this order${topics.length > count ? " (use the first ones; the rest are spare)" : ""}:`,
      ...topics.map((topic, index) => `  ${index + 1}. ${topic}`),
      "Stay inside the topic; if a topic is broad, choose a specific practical point within it."
    );
  } else if (batch && batch.total > 1) {
    task.push(
      `These questions are group ${batch.index + 1} of ${batch.total} made at the same time. Split the syllabus of this technology into ${batch.total} parts in its usual teaching order and ask ONLY from part ${batch.index + 1}, so that the groups do not overlap.`
    );
  }
  const shape =
    part === "short"
      ? '{"shortQuestions":[{"question":"...","expectedAnswer":"..."}]}'
      : '{"mcqs":[{"question":"...","options":["...","...","...","..."],"correctIndex":0}]}';

  // Tarteeb DeepSeek ke "prefix cache" ke liye: jo hissa calls mein bilkul ek jaisa hai woh pehle — qaide, zaban, JSON
  // shape (har hisse + zaban ke liye ek), phir technology / level, phir pichle sawal (isi paper ki sab calls mein wahi).
  // Har call ka apna hissa (tadaad, outline ke topics, focus, isi paper ke sawal, variation code) sab se aakhir mein —
  // is tarah groups / top-up / badle hue sawal ki calls ka shuru wala bara hissa cache se (sasta aur tez). Matn wahi.
  const lines = [
    ...questionRules(part),
    LANGUAGE_RULES[request.language],
    // Examiner (admin) English / Urdu parhta hai — Arabic / Urdu test mein bhi key points English mein.
    part === "short" && request.language !== "english"
      ? 'Exception: "expectedAnswer" is only for the examiner, so ALWAYS write "expectedAnswer" in simple English (Latin letters), even though the question itself is in another language.'
      : "",
    request.extraNote?.trim() ? `Extra instruction from the institute: ${request.extraNote.trim()}` : "",
    "",
    "JSON shape:",
    shape,
    "",
    `Diploma: ${request.diplomaName}`,
    `Technology: ${request.technologyName}`,
    request.topics?.trim() ? `Syllabus / topics to use: ${request.topics.trim()}` : "",
    `Test level: ${request.level} of 5 (1 = easiest, 5 = hardest).`,
    `Difficulty for this level (follow it exactly - not easier, not harder): ${request.difficulty.trim()}`,
    LEVEL_THINKING[request.level] || "",
    avoid.length > 0
      ? `\nDo NOT repeat or closely paraphrase any of these earlier questions:\n- ${avoid.join("\n- ")}`
      : "",
    "",
    ...task,
    topics.length > 0 ? "" : `For this paper give extra weight to: ${pickFocus(pick).join("; ")}.`,
    inPaper.length > 0 ? `Questions already in this paper (do not repeat these either):\n- ${inPaper.join("\n- ")}` : "",
    `Variation code: ${randomInt(100000, 999999)} - use it to choose a different mix of sub-topics each time.`,
    avoid.length > 0 || inPaper.length > 0 ? "Do not repeat any earlier question listed above." : "",
  ];

  return { system: SYSTEM_PROMPT, user: lines.filter((line, index, all) => line || all[index - 1]).join("\n") };
}

export function cleanText(value: unknown, max = 600): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function extractJsonObject(raw: string): unknown {
  const text = raw.replace(/```(?:json)?/gi, "").trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("AI ka jawab JSON nahi tha");
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch (error) {
    // AI ne JSON ke baad kuch aur bhi likh diya (doosra object / wazahat) — pehla mukammal object kaafi hai
    // (warna poori call zaya, aur dobara call = dobara tokens).
    const first = firstJsonObject(text, start);
    if (first === null) throw error;
    return JSON.parse(first);
  }
}

// `start` wale "{" se us ka jora "}" tak (string ke andar ke qausain nazar-andaz).
function firstJsonObject(text: string, start: number): string | null {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return text.slice(start, index + 1);
    }
  }
  return null;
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
// `minimum` (ikhtiyari): itne theek sawal mil jayein to qubool (zyada mange the, kuch radd hue) — warna error.
export function parseGeneratedQuestions(
  raw: string,
  shortCount: number,
  mcqCount: number,
  minimum?: { short?: number; mcq?: number }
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

  if (shortQuestions.length < (minimum?.short ?? shortCount) || mcqs.length < (minimum?.mcq ?? mcqCount)) {
    throw new Error(
      `AI ne poore sawal nahi diye (short ${shortQuestions.length}/${shortCount}, MCQ ${mcqs.length}/${mcqCount})`
    );
  }
  return { shortQuestions, mcqs };
}

// ── AI ka jaiza: bane hue sawal ek "chief examiner" AI dobara parakhta hai ──────────

const REVIEW_SYSTEM_PROMPT = [
  "You are the chief examiner who checks a draft test paper before it is given to a candidate",
  "in Pakistan's technical, vocational and medical education system. You are strict, precise and fair.",
  "You solve every question yourself before judging it.",
  "Reply with exactly one JSON object and nothing else (no markdown, no comments).",
].join(" ");

const LANGUAGE_LABELS: Record<QuestionLanguage, string> = {
  english: "English",
  urdu: "Urdu (Urdu script)",
  arabic: "Arabic",
  roman_urdu: "Roman Urdu",
};

// `others`: isi paper ke baqi sawal (pehle hi parakhe hue) — doosre round mein sirf badle hue sawal parakhte hain, baqi
// sirf "dohrao na ho" ke liye saath. `earlier`: sirf student ke apne pichle sawal (ownQuestions) — doosron ke papers
// se lafz ba lafz wapas aaya sawal server khud nikaal deta hai.
export function buildReviewPrompt(request: QuestionRequest, part: QuestionPart, items: QuestionItem[], others: string[] = []) {
  const earlier = (request.ownQuestions ?? request.avoidQuestions ?? []).filter(Boolean).slice(0, MAX_AVOID_QUESTIONS);
  const otherInPaper = others.filter(Boolean);
  const draft = items
    .map((item, index) => {
      if ("options" in item) {
        const options = item.options.map((option, optionIndex) => `${optionIndex + 1}) ${option}`).join("  ");
        return `${index + 1}. ${item.question}\n   Options: ${options}\n   Marked correct: ${item.correctIndex + 1}`;
      }
      return `${index + 1}. ${item.question}\n   Expected answer: ${item.expectedAnswer}`;
    })
    .join("\n");
  // Tarteeb (prefix cache): pehle sabit hidayat + JSON shape, phir technology / outline / level, phir pichle sawal,
  // aakhir mein draft (har call ka apna).
  const lines = [
    'Check every draft question below. Mark "ok": false when ANY of these is true:',
    part === "short"
      ? "- it contains a factual or technical error, or the expected answer is wrong;"
      : "- it contains a factual or technical error; the marked option is wrong; more than one option is correct; or no option is correct;",
    "- it is ambiguous, incomplete, garbled or meaningless, or needs a figure / table that is not given;",
    "- it is not about this technology, or is not part of what is taught in Pakistan for it;",
    request.outline ? "- it is outside the course outline given below;" : "",
    "- it can be answered by rote memory alone (a bare definition, a list, the full form of an abbreviation, a date or a name) instead of understanding and applying the knowledge;",
    "- it is far too easy or far too hard for the stated level;",
    "- it is not written in the required language;",
    "- it asks the same thing as another question in this draft (keep the first one, reject the later one), as one of the other questions of this paper or as one of the earlier questions listed below.",
    'Otherwise mark "ok": true. Do not rewrite anything. Give a short reason (in English) only when "ok" is false.',
    part === "mcq" ? 'For every question also return "answer": the number (1-4) of the option that YOU find correct.' : "",
    "",
    "JSON shape:",
    part === "mcq" ? '{"review":[{"n":1,"ok":true,"answer":2,"reason":""}]}' : '{"review":[{"n":1,"ok":true,"reason":""}]}',
    "",
    `Diploma: ${request.diplomaName}`,
    `Technology: ${request.technologyName}`,
    request.outline
      ? `Course outline for this level (the ONLY allowed topics): ${outlineSummary(request.outline)}`
      : request.topics?.trim()
        ? `Syllabus / topics: ${request.topics.trim()}`
        : "",
    `Test level: ${request.level} of 5 (1 = easiest, 5 = hardest). Difficulty: ${request.difficulty.trim()}`,
    `Required language of the questions: ${LANGUAGE_LABELS[request.language]}.`,
    earlier.length > 0
      ? `\nEarlier questions (already given to this candidate or used in recent papers):\n- ${earlier.join("\n- ")}`
      : "",
    otherInPaper.length > 0
      ? `\nOther questions of this paper (already checked - do not judge them; only reject a draft question that asks the same thing as one of them):\n- ${otherInPaper.join("\n- ")}`
      : "",
    "",
    "Draft:",
    draft,
  ];
  return { system: REVIEW_SYSTEM_PROMPT, user: lines.filter((line, index, all) => line || all[index - 1]).join("\n") };
}

export type ReviewVerdict = { index: number; ok: boolean; reason: string };

// Jaiza lene wale ka jawab → har sawal ka faisla. MCQ mein us ka apna hal nishan
// zada jawab se na mile to bhi radd. Jis sawal ka zikr hi nahi — us par koi faisla nahi.
export function parseReview(raw: string, items: QuestionItem[]): ReviewVerdict[] {
  const data = extractJsonObject(raw) as { review?: unknown };
  if (!Array.isArray(data.review)) throw new Error("AI jaiza: review list nahi mili");
  const verdicts = new Map<number, ReviewVerdict>();
  for (const entry of data.review) {
    const row = entry as { n?: unknown; ok?: unknown; answer?: unknown; reason?: unknown };
    const index = Number(row?.n) - 1;
    if (!Number.isInteger(index) || index < 0 || index >= items.length || verdicts.has(index)) continue;
    const item = items[index];
    let ok = row.ok !== false && row.ok !== "false";
    let reason = cleanText(row.reason, 160);
    const answer = Number(row.answer);
    if (ok && "options" in item && Number.isInteger(answer) && answer >= 1 && answer <= item.options.length && answer - 1 !== item.correctIndex) {
      ok = false;
      reason = reason || `marked option ${item.correctIndex + 1}, reviewer found option ${answer} correct`;
    }
    verdicts.set(index, { index, ok, reason: ok ? "" : reason || "rejected by reviewer" });
  }
  return [...verdicts.values()].sort((a, b) => a.index - b.index);
}

// Doosre round mein sirf kuch sawal parakhe (`indexes` = paper mein un ki jagah) — faisle ka number wapas paper ki
// jagah par.
export function mapSubsetVerdicts(verdicts: ReviewVerdict[], indexes: number[]): ReviewVerdict[] {
  return verdicts
    .filter((verdict) => verdict.index >= 0 && verdict.index < indexes.length)
    .map((verdict) => ({ ...verdict, index: indexes[verdict.index] }));
}

// Admin ko (review screen / AI check) ek line mein.
export function reviewSummary(review: QuestionReview): string {
  if (review.skipped) return `AI jaiza nahi ho saka (${review.skipped})`;
  return `AI jaiza: ${review.checked} sawal check, ${review.rejected} radd, ${review.replaced} badle`;
}

export async function generateTestQuestions(
  request: QuestionRequest,
  // review: false → jaiza nahi (sirf tests ke liye; asal test mein hamesha jaiza).
  options: { settings?: SiteSettings; attempts?: number; timeoutMs?: number; budgetMs?: number; review?: boolean } = {}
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
  // `minimum`: itne theek sawal aa jayein to kaafi (batch.count zaroorat se zyada mangwaya ho).
  async function runBatch(part: QuestionPart, batch: QuestionBatch, req: QuestionRequest, minimum = batch.count): Promise<QuestionItem[]> {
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
          ? parseGeneratedQuestions(raw, batch.count, 0, { short: minimum }).shortQuestions
          : parseGeneratedQuestions(raw, 0, batch.count, { mcq: minimum }).mcqs;
      } catch (error) {
        lastError = error;
      }
    }
    const message = lastError instanceof Error ? lastError.message : String(lastError ?? "waqt khatam");
    throw new Error(`${part === "short" ? "short" : "MCQ"}: ${message.slice(0, 280)}`);
  }

  const earlierKeys = new Set([...(request.avoidQuestions || []), ...(request.ownQuestions || [])].map(questionKey));
  const review: QuestionReview = { checked: 0, rejected: 0, replaced: 0, skipped: "", notes: [] };
  // Course outline ho to har sawal ka topic yahin se (random; short + MCQ ek hi dealer — paper mein topics phail jayein).
  const dealer: TopicDealer | null = request.outline ? createTopicDealer(request.outline) : null;
  const topicsFor = (count: number) => (dealer ? dealer.deal(count) : undefined);

  // Chief examiner ka jaiza (ek call). Nakaam ho to null — test phir bhi chalta hai.
  async function reviewItems(part: QuestionPart, items: QuestionItem[], others: string[] = []): Promise<ReviewVerdict[] | null> {
    const remaining = deadline - Date.now();
    if (remaining < 12_000) {
      review.skipped = review.skipped || "waqt kam tha";
      return null;
    }
    try {
      const { system, user } = buildReviewPrompt(request, part, items, others);
      const raw = await callBotJson(settings, system, user, '{"review"', 2000, Math.min(25_000, remaining - 5_000), {
        noThinking: true,
      });
      const verdicts = parseReview(raw, items);
      review.checked += verdicts.length;
      return verdicts;
    } catch (error) {
      review.skipped = review.skipped || (error instanceof Error ? error.message : "error").slice(0, 80);
      return null;
    }
  }

  // Radd shuda sawal → naye (isi paper aur pichle sawalon se alag), phir un ka bhi jaiza (waqt ho to).
  async function reviewAndFix(part: QuestionPart, items: QuestionItem[]): Promise<QuestionItem[]> {
    let current = items;
    // Pehla round: poora draft. Doosra round: sirf badle hue sawal (baqi pehle hi parakhe ja chuke — un par doosre
    // round ka faisla waise bhi istemal nahi hota tha); baqi sawal sirf "dohrao na ho" ke liye matn ki shakal mein.
    let subset = items.map((_, index) => index);
    for (let round = 0; round < 2; round += 1) {
      if (subset.length === 0) return current;
      const picked = new Set(subset);
      const others = round === 0 ? [] : current.filter((_, index) => !picked.has(index)).map((item) => item.question);
      const raw = await reviewItems(part, subset.map((index) => current[index]), others);
      if (!raw) return current;
      const verdicts = mapSubsetVerdicts(raw, subset);
      const bad = verdicts.filter((verdict) => !verdict.ok);
      if (round === 0) review.rejected += bad.length;
      if (bad.length === 0) return current;
      for (const verdict of bad) {
        if (review.notes.length < 12) review.notes.push({ part, question: current[verdict.index].question, reason: verdict.reason });
      }
      if (round === 1 || deadline - Date.now() < 14_000) return current;
      let fresh: QuestionItem[];
      try {
        // Pichli list wahi (cache), isi paper ke sawal alag "inPaper" mein (hadd 90 mein kat-te nahi).
        fresh = await runBatch(
          part,
          {
            index: 0,
            total: 1,
            count: bad.length + BATCH_SPARE,
            topics: topicsFor(bad.length + BATCH_SPARE),
            inPaper: current.map((item) => item.question),
          },
          request,
          1
        );
      } catch {
        return current;
      }
      const taken = new Set(current.map((item) => questionKey(item.question)));
      const next = [...current];
      const replacedAt: number[] = [];
      for (const verdict of bad) {
        const replacement = fresh.find((item) => {
          const key = questionKey(item.question);
          return !taken.has(key) && !earlierKeys.has(key);
        });
        if (!replacement) continue;
        taken.add(questionKey(replacement.question));
        next[verdict.index] = replacement;
        replacedAt.push(verdict.index);
        review.replaced += 1;
      }
      current = next;
      subset = replacedAt;
    }
    return current;
  }

  // Ek hissa: sab groups saath saath → milao (dohraye hue hatao) → kam hon to
  // waqt ho to mazeed calls se poore.
  async function runPart(part: QuestionPart, total: number): Promise<QuestionItem[]> {
    const sizes = splitBatches(total);
    // Har group se ek sawal zyada (BATCH_SPARE) mangwao: AI aksar ek do sawal dohra deta hai (groups ke darmiyan ya
    // pichle papers se) — faltu sawal se tadaad poori rehti hai, warna test shuru hi nahi hota tha (e2e: 14/15).
    const groups = await Promise.all(
      sizes.map((count, index) =>
        runBatch(
          part,
          { index, total: sizes.length, count: count + BATCH_SPARE, topics: topicsFor(count + BATCH_SPARE) },
          request,
          count
        )
      )
    );
    // Pichle papers wala sawal lafz ba lafz wapas aa jaye to wahin nikaal do.
    const fresh = groups.map((group) => group.filter((item) => !earlierKeys.has(questionKey(item.question))));
    let items = mergeUniqueQuestions(fresh, total);
    // Kam reh jayein (AI ne dohraye hue diye) to waqt ke andar do dafa tak aur mangwao — har dafa zaroorat se
    // 2 zyada, taake koi phir dohraya nikle tab bhi tadaad poori ho. (Pehle sirf ek koshish thi aur theek utne hi
    // mangte the: 15 mein se 13 alag bane to test shuru hi nahi hota tha.)
    for (let round = 0; round < 2 && items.length < total && deadline - Date.now() >= 12_000; round += 1) {
      const missing = total - items.length;
      const extra = await runBatch(
        part,
        { index: 0, total: 1, count: missing + 2, topics: topicsFor(missing + 2), inPaper: items.map((item) => item.question) },
        request,
        1
      ).catch(() => [] as QuestionItem[]);
      items = mergeUniqueQuestions([items, extra.filter((item) => !earlierKeys.has(questionKey(item.question)))], total);
    }
    if (items.length < total) {
      throw new Error(`${part === "short" ? "short" : "MCQ"}: ${items.length}/${total} alag sawal bane`);
    }
    return options.review === false ? items : reviewAndFix(part, items);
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
      review: options.review === false ? { ...review, skipped: "band" } : review,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`AI sawal tayyar nahi kar saka: ${message.slice(0, 300)}`);
  }
}

export type QuestionItem = ShortQuestion | McqQuestion;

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
