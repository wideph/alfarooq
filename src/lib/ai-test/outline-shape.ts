// Course outline ka dhancha + jaanch (AI se likhwate waqt bhi, aur test mein poori file par bhi).

export const OUTLINE_LEVELS = 5;
export const OUTLINE_MIN_TOPICS = 5;
export const OUTLINE_MAX_TOPICS = 9;
export const OUTLINE_TOPIC_MAX = 90;

export type OutlineLocale = "en" | "ur" | "ar";
export type OutlineLevel = Record<OutlineLocale, string[]>;
export type OutlineEntry = {
  name: Record<OutlineLocale, string>;
  field: "technical" | "medical";
  // levels[0] = Level 1 … levels[4] = Level 5; har level sirf apne NAYE topics (neeche wale shamil samjhe jate hain).
  levels: OutlineLevel[];
};
export type OutlineFile = {
  version: number;
  generatedAt: string;
  model: string;
  outlines: Record<string, OutlineEntry>;
};

const ARABIC_SCRIPT = /[\u0600-\u06FF]/;

export function cleanTopic(value: unknown): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .replace(/^\s*(?:[-•*]|\d+[.)])\s+/, "")
    .replace(/[.;،؛]+$/u, "")
    .trim();
}

function topicKey(value: string) {
  return value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
}

// Kacha AI jawab → saaf outline. Dohraye hue topics (kisi bhi level mein pehle aa chuke) teeno zabanon se ek saath
// nikalte hain (tarteeb barabar rahe); kami / ghalat zaban / ghalat ginti par error.
export function validateOutline(input: { name: Record<OutlineLocale, string>; field: "technical" | "medical"; levels: unknown }): OutlineEntry {
  if (!Array.isArray(input.levels) || input.levels.length !== OUTLINE_LEVELS) {
    throw new Error(`levels ${Array.isArray(input.levels) ? input.levels.length : 0}/${OUTLINE_LEVELS}`);
  }
  const seen = new Set<string>();
  const levels: OutlineLevel[] = input.levels.map((raw, index) => {
    const row = (raw ?? {}) as Partial<Record<OutlineLocale, unknown>>;
    const lists = (["en", "ur", "ar"] as const).map((locale) => (Array.isArray(row[locale]) ? (row[locale] as unknown[]).map(cleanTopic) : []));
    const [en, ur, ar] = lists;
    if (en.length !== ur.length || en.length !== ar.length) {
      throw new Error(`level ${index + 1}: ginti barabar nahi (en ${en.length}, ur ${ur.length}, ar ${ar.length})`);
    }
    const level: OutlineLevel = { en: [], ur: [], ar: [] };
    for (let item = 0; item < en.length; item += 1) {
      const key = topicKey(en[item]);
      if (!key || !ur[item] || !ar[item]) continue;
      if (seen.has(key)) continue;
      if ([en[item], ur[item], ar[item]].some((text) => text.length < 2 || text.length > OUTLINE_TOPIC_MAX)) {
        throw new Error(`level ${index + 1}: topic ki lambai ghalat ("${en[item].slice(0, 40)}")`);
      }
      seen.add(key);
      level.en.push(en[item]);
      level.ur.push(ur[item]);
      level.ar.push(ar[item]);
    }
    if (level.en.length < OUTLINE_MIN_TOPICS || level.en.length > OUTLINE_MAX_TOPICS) {
      throw new Error(`level ${index + 1}: ${level.en.length} topics (${OUTLINE_MIN_TOPICS}–${OUTLINE_MAX_TOPICS} chahiye)`);
    }
    for (const locale of ["ur", "ar"] as const) {
      const native = level[locale].filter((text) => ARABIC_SCRIPT.test(text)).length;
      if (native < Math.ceil(level[locale].length * 0.7)) throw new Error(`level ${index + 1}: ${locale} topics us zaban mein nahi`);
    }
    if (level.en.some((text) => ARABIC_SCRIPT.test(text))) throw new Error(`level ${index + 1}: en mein Urdu / Arabic`);
    return level;
  });
  return { name: input.name, field: input.field, levels };
}

// Har outline ek line par (git diff mein ek technology ki tabdeeli saaf nazar aaye).
export function serializeOutlines(file: OutlineFile): string {
  const keys = Object.keys(file.outlines).sort();
  const body = keys.map((key) => `    ${JSON.stringify(key)}: ${JSON.stringify(file.outlines[key])}`).join(",\n");
  return [
    "{",
    `  "version": ${JSON.stringify(file.version)},`,
    `  "generatedAt": ${JSON.stringify(file.generatedAt)},`,
    `  "model": ${JSON.stringify(file.model)},`,
    `  "outlines": {${keys.length ? `\n${body}\n  ` : ""}}`,
    "}",
    "",
  ].join("\n");
}
