import type { SiteSettings } from "@prisma/client";
import { callBotJson } from "@/lib/bot-ai";
import { fetchPrivateSiteSettingsFromDb } from "@/lib/get-site-settings";
import type { Locale } from "@/lib/ai-test/i18n";
import {
  LANGUAGE_RULES,
  aiKeyProblem,
  cleanText,
  extractJsonObject,
  type McqQuestion,
  type ShortQuestion,
} from "@/lib/ai-test/questions";
import { TEST_LANGUAGE_TO_QUESTION } from "@/lib/ai-test/texts";

// Test ke dauran sawalon ki zaban badalna: jari test ke sawal (short + MCQ) nayi zaban mein. Short sawal ek call mein,
// MCQ 6-6 ke hisson mein — sab hisse saath saath (bara Level 5 paper bhi waqt ke andar). Har sawal ka "id" (S1, M3) aur
// har option ka number ("1) ", "2) ") AI ko wapas likhna lazmi: tarteeb zara bhi badli to tarjuma rad (warna student
// tarjume wala option C chunta aur jaanch asal option C par hoti — ghalat number). Tarjuma attempt mein mehfooz:
// usi zaban par dobara aane par koi AI call nahi; aadha kamyab ho to agli koshish sirf baqi hisse ki.

const LANGUAGE_NAMES: Record<Locale, string> = { ur: "Urdu (Urdu script)", en: "English", ar: "Arabic" };

// Ek hisse mein kitne MCQ (chhota hissa = tez jawab, ghalti ho to sirf woh hissa dobara).
export const MCQ_CHUNK = 6;

const SYSTEM_PROMPT = [
  "You are a precise translator of technical, vocational and medical exam papers used in Pakistan.",
  "You translate meaning exactly: never add, remove, explain or hint at anything, and never change which option is correct.",
  "Reply with exactly one JSON object and nothing else (no markdown, no comments).",
].join(" ");

export type TranslatedPaper = {
  short: string[];
  mcqs: Array<{ question: string; options: string[] }>;
};

// Kaun se sawal (asal paper mein index) is hisse mein hain.
export type TranslationChunk = { short: number[]; mcqs: number[] };
export type TranslationPart = { chunk: TranslationChunk; paper: TranslatedPaper };

export function fullChunk(short: ShortQuestion[], mcqs: McqQuestion[]): TranslationChunk {
  return { short: short.map((_, index) => index), mcqs: mcqs.map((_, index) => index) };
}

// Sirf woh sawal jin ka is zaban mein tarjuma abhi nahi: short ek hissa, MCQ `group` ke hisse.
export function missingChunks(short: ShortQuestion[], mcqs: McqQuestion[], to: Locale, group = MCQ_CHUNK): TranslationChunk[] {
  const shortIdx = short.flatMap((item, index) => (item.tr?.[to] ? [] : [index]));
  const mcqIdx = mcqs.flatMap((item, index) => (item.tr?.[to] ? [] : [index]));
  const chunks: TranslationChunk[] = [];
  if (shortIdx.length) chunks.push({ short: shortIdx, mcqs: [] });
  for (let start = 0; start < mcqIdx.length; start += group) chunks.push({ short: [], mcqs: mcqIdx.slice(start, start + group) });
  return chunks;
}

// Arabi (٠-٩) / Farsi-Urdu (۰-۹) hindse → 0-9.
export function asciiDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0));
}

// Kisi option mein aane wale adad (tarteeb ki jaanch ke liye): "1,000" = "1000", Arabi "٫" = ".".
export function numbersIn(text: string): string {
  const normal = asciiDigits(text)
    .replace(/٫/g, ".")
    .replace(/٬/g, "")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1");
  return (normal.match(/\d+(?:\.\d+)?/g) || []).join(",");
}

// "S3" / "s 3" / "3" → 3 (sawal ka number); kuch aur → NaN.
function idNumber(value: unknown, letter: "S" | "M"): number {
  const match = asciiDigits(String(value ?? "")).trim().toUpperCase().match(new RegExp(`^${letter}?\\s*-?\\s*(\\d{1,3})$`));
  return match ? Number(match[1]) : Number.NaN;
}

// Option ke shuru ka number: "1) ", "(2) ", "3. ", "٤) " → { number, text }. Number na ho to null.
const OPTION_PREFIX = /^\s*[([]?\s*([0-9٠-٩۰-۹]{1,2})\s*(?:[)\]]|[.:۔\-–](?=\s))\s*/;
function splitOption(raw: unknown): { number: number; text: string } | null {
  const text = String(raw ?? "");
  const match = text.match(OPTION_PREFIX);
  if (!match) return null;
  return { number: Number(asciiDigits(match[1])), text: cleanText(text.slice(match[0].length), 200) };
}

export function buildTranslatePrompt(short: ShortQuestion[], mcqs: McqQuestion[], to: Locale, chunk = fullChunk(short, mcqs)) {
  const shortIds = chunk.short.map((index) => `S${index + 1}`);
  const mcqIds = chunk.mcqs.map((index) => `M${index + 1}`);
  const lines = [
    `Translate these exam questions into ${LANGUAGE_NAMES[to]}.`,
    LANGUAGE_RULES[TEST_LANGUAGE_TO_QUESTION[to]],
    "Keep every question at its id and every option at its number: never reorder, sort, merge or drop anything.",
    'Copy each "id" exactly as given (S1, M3 ...). Start every option with its number exactly as given ("1) ", "2) " ...), written with the digits 1-9.',
    "Keep numbers, units, formulas, symbols, codes and standard technical abbreviations unchanged.",
  ];
  if (chunk.short.length) {
    lines.push("", "Short questions:", ...chunk.short.map((index, n) => `${shortIds[n]}. ${short[index].question}`));
  }
  if (chunk.mcqs.length) {
    lines.push(
      "",
      "Multiple-choice questions:",
      ...chunk.mcqs.map(
        (index, n) => `${mcqIds[n]}. ${mcqs[index].question}\n${mcqs[index].options.map((option, k) => `   ${k + 1}) ${option}`).join("\n")}`
      )
    );
  }
  const shortShape = shortIds.length ? `[{"id":"${shortIds[0]}","q":"..."}]` : "[]";
  const mcqShape = mcqIds.length ? `[{"id":"${mcqIds[0]}","q":"...","o":["1) ...","2) ...","3) ...","4) ..."]}]` : "[]";
  lines.push("", "JSON shape (every id above, in the same order):", `{"short":${shortShape},"mcqs":${mcqShape}}`);
  return { system: SYSTEM_PROMPT, user: lines.join("\n") };
}

// Ginti, id, options ki tadaad / number zara bhi ghalat → error (aadha ya ulta tarjuma kabhi nahi).
export function parseTranslation(raw: string, short: ShortQuestion[], mcqs: McqQuestion[], chunk = fullChunk(short, mcqs)): TranslatedPaper {
  const data = extractJsonObject(raw) as { short?: unknown; mcqs?: unknown };
  const shortRaw = Array.isArray(data.short) ? data.short : [];
  const mcqRaw = Array.isArray(data.mcqs) ? data.mcqs : [];
  if (shortRaw.length !== chunk.short.length || mcqRaw.length !== chunk.mcqs.length) {
    throw new Error(`tarjume ki ginti ghalat (short ${shortRaw.length}/${chunk.short.length}, MCQ ${mcqRaw.length}/${chunk.mcqs.length})`);
  }

  const translatedShort = shortRaw.map((item, n) => {
    const row = item as { id?: unknown; q?: unknown } | null;
    const expected = chunk.short[n] + 1;
    if (idNumber(row?.id, "S") !== expected) throw new Error(`S${expected}: sawalon ki tarteeb badli`);
    const question = cleanText(row?.q);
    if (!question) throw new Error(`S${expected}: khali sawal`);
    return question;
  });

  const translatedMcqs = mcqRaw.map((item, n) => {
    const row = item as { id?: unknown; q?: unknown; o?: unknown } | null;
    const index = chunk.mcqs[n];
    const original = mcqs[index].options;
    if (idNumber(row?.id, "M") !== index + 1) throw new Error(`M${index + 1}: sawalon ki tarteeb badli`);
    const question = cleanText(row?.q);
    const rawOptions = Array.isArray(row?.o) ? row.o : [];
    if (!question || rawOptions.length !== original.length) throw new Error(`M${index + 1}: options ghalat`);
    const options = rawOptions.map((option, k) => {
      const part = splitOption(option);
      if (!part || part.number !== k + 1) throw new Error(`M${index + 1}: options ki tarteeb badli`);
      if (!part.text) throw new Error(`M${index + 1}: khali option`);
      return part.text;
    });
    // Adad wali jaanch: tarjume wale option ke adad kisi DOOSRE asal option ke barabar (aur apne se mukhtalif) → jagah
    // badli. Adad lafzon mein likhe hon (koi adad nahi) to yeh jaanch kuch nahi kehti.
    options.forEach((text, k) => {
      const found = numbersIn(text);
      if (!found || found === numbersIn(original[k])) return;
      if (original.some((other, j) => j !== k && numbersIn(other) === found)) throw new Error(`M${index + 1}: options ki tarteeb badli`);
    });
    return { question, options };
  });

  return { short: translatedShort, mcqs: translatedMcqs };
}

// Ek hissa: AI call + jaanch, ghalti par ek dafa dobara (sirf yahi hissa).
async function translateChunk(
  settings: SiteSettings,
  short: ShortQuestion[],
  mcqs: McqQuestion[],
  to: Locale,
  chunk: TranslationChunk,
  timeoutMs: number
): Promise<TranslatedPaper> {
  const { system, user } = buildTranslatePrompt(short, mcqs, to, chunk);
  // Urdu / Arabi mein English se kai guna zyada tokens — phir bhi hadd (bekaar lamba jawab nahi).
  const maxTokens = Math.min(4000, 600 + 350 * chunk.mcqs.length + 250 * chunk.short.length);
  let lastError: unknown = null;
  for (let tryNo = 0; tryNo < 2; tryNo += 1) {
    try {
      const raw = await callBotJson(settings, system, user, '{"short"', maxTokens, timeoutMs, { noThinking: true });
      return parseTranslation(raw, short, mcqs, chunk);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("tarjuma nahi ho saka");
}

// Paper ke baqi (be-tarjuma) hisse saath saath. Kamyab hisse `parts` mein (mehfooz karne ke liye) — koi hissa na bane
// to `error` bhi (poori zaban tab hi dikhti hai jab har sawal ka tarjuma ho).
export async function translatePaper(
  short: ShortQuestion[],
  mcqs: McqQuestion[],
  to: Locale,
  options: { settings?: SiteSettings; timeoutMs?: number } = {}
): Promise<{ parts: TranslationPart[]; error: Error | null }> {
  const settings = options.settings || (await fetchPrivateSiteSettingsFromDb());
  const problem = aiKeyProblem(settings);
  if (problem) throw new Error(problem);
  const chunks = missingChunks(short, mcqs, to);
  const results = await Promise.allSettled(
    chunks.map((chunk) => translateChunk(settings, short, mcqs, to, chunk, options.timeoutMs ?? 22_000))
  );
  const parts: TranslationPart[] = [];
  let error: Error | null = null;
  results.forEach((result, index) => {
    if (result.status === "fulfilled") parts.push({ chunk: chunks[index], paper: result.value });
    else error ??= result.reason instanceof Error ? result.reason : new Error(String(result.reason));
  });
  return { parts, error };
}

// Paper mein tarjuma jor do (asal sawal / sahih jawab / tarteeb wahi). `chunk`: tarjuma kin sawalon ka hai.
export function withTranslation(
  short: ShortQuestion[],
  mcqs: McqQuestion[],
  to: Locale,
  paper: TranslatedPaper,
  chunk = fullChunk(short, mcqs)
): { short: ShortQuestion[]; mcqs: McqQuestion[] } {
  const shortText = new Map(chunk.short.map((index, n) => [index, paper.short[n]] as const));
  const mcqText = new Map(chunk.mcqs.map((index, n) => [index, paper.mcqs[n]] as const));
  return {
    short: short.map((item, index) => {
      const text = shortText.get(index);
      return text ? { ...item, tr: { ...item.tr, [to]: text } } : item;
    }),
    mcqs: mcqs.map((item, index) => {
      const text = mcqText.get(index);
      // Options ki ginti asal se mukhtalif ho (kabhi nahi hona chahiye) to yeh tarjuma nahi jorna.
      return text && text.options.length === item.options.length ? { ...item, tr: { ...item.tr, [to]: text } } : item;
    }),
  };
}

// Kai hisse ek saath jorna (taaza paper par — doosri zaban ka mehfooz tarjuma wahi rehta hai).
export function applyTranslation(
  short: ShortQuestion[],
  mcqs: McqQuestion[],
  to: Locale,
  parts: TranslationPart[]
): { short: ShortQuestion[]; mcqs: McqQuestion[] } {
  return parts.reduce((paper, part) => withTranslation(paper.short, paper.mcqs, to, part.paper, part.chunk), { short, mcqs });
}

// Kya poora paper is zaban mein mojood hai (asal zaban ya mehfooz tarjuma)?
export function paperHasLanguage(original: string, short: ShortQuestion[], mcqs: McqQuestion[], language: Locale): boolean {
  if (original === language) return true;
  return short.every((item) => Boolean(item.tr?.[language])) && mcqs.every((item) => Boolean(item.tr?.[language]));
}
