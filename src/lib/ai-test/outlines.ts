import { randomInt } from "crypto";
import data from "@/lib/ai-test/outlines.json";
import { outlineKey } from "@/lib/ai-test/outline-key";
import type { OutlineEntry, OutlineFile } from "@/lib/ai-test/outline-shape";
import type { Locale } from "@/lib/ai-test/i18n";

// Kabiliq Test ke course outlines (sirf topics, 5 level) — `outlines.json` (scripts/kabiliq-outlines se bane, repo mein).
// Website par har technology ka outline page; AI test ISI outline se banta hai: level L ka paper level 1…L ke topics se
// (level L ke apne naye topics par zyada zor), har sawal ek random chune hue topic par.

const FILE = data as unknown as OutlineFile;

export function getOutline(key: string): OutlineEntry | null {
  return Object.prototype.hasOwnProperty.call(FILE.outlines, key) ? FILE.outlines[key] : null;
}

export function outlineKeys(): string[] {
  return Object.keys(FILE.outlines).sort();
}

export function outlineCount(): number {
  return Object.keys(FILE.outlines).length;
}

// Technology (database row) ka English naam: i18n.en.name, warna asal naam (catalog mein English hi hai).
export function technologyEnglishName(technology: { name: string; i18n?: unknown }): string {
  const i18n = technology.i18n as { en?: { name?: unknown } } | null | undefined;
  const english = typeof i18n?.en?.name === "string" ? i18n.en.name.trim() : "";
  return english || technology.name;
}

export function technologyOutlineKey(technology: { name: string; i18n?: unknown }): string | null {
  const key = outlineKey(technologyEnglishName(technology));
  if (getOutline(key)) return key;
  // Admin ne naam mein farq rakha ho (misal "Civil Technology" bimuqabla "Civil Technology (DAE)") — asal naam bhi.
  const fallback = outlineKey(technology.name);
  return getOutline(fallback) ? fallback : null;
}

export type OutlineView = {
  key: string;
  name: string;
  field: "technical" | "medical";
  levels: Array<{ level: number; topics: string[] }>;
  topicCount: number;
};

export function outlineView(key: string, locale: Locale): OutlineView | null {
  const entry = getOutline(key);
  if (!entry) return null;
  const levels = entry.levels.map((level, index) => ({ level: index + 1, topics: level[locale] }));
  return {
    key,
    name: entry.name[locale] || entry.name.en,
    field: entry.field,
    levels,
    topicCount: levels.reduce((sum, level) => sum + level.topics.length, 0),
  };
}

// ── AI ke liye: level L ke topics (English mein — AI English topic se sawal kisi bhi zaban mein banata hai) ──

export type OutlineTopics = {
  // Level L ke apne (naye) topics.
  current: string[];
  // Level 1…L-1 ke topics (level L mein shamil).
  earlier: string[];
};

export function outlineTopicsForLevel(entry: OutlineEntry, level: number): OutlineTopics {
  const index = Math.max(1, Math.min(entry.levels.length, Math.round(level))) - 1;
  return {
    current: [...entry.levels[index].en],
    earlier: entry.levels.slice(0, index).flatMap((item) => item.en),
  };
}

// Level ka poora (jama) outline ek line mein — AI jaiza lene wale ko (kya sawal outline se bahar to nahi).
export function outlineSummary(topics: OutlineTopics): string {
  return [...topics.earlier, ...topics.current].join("; ");
}

function shuffled<T>(items: T[], pick: (max: number) => number): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = pick(index + 1);
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

// Paper ke topics baantne wala: har sawal ko ek topic (random). Level L ke apne topics ~55%, pichle levels ke ~45%
// (level 1 par sab apne). Topics khatam hon to dobara shuffle ho kar (koi topic do dafa tab hi jab paper bara ho).
export function createTopicDealer(topics: OutlineTopics, pick: (max: number) => number = randomInt) {
  const pools = {
    current: { all: topics.current, queue: [] as string[] },
    earlier: { all: topics.earlier, queue: [] as string[] },
  };
  let dealt = 0;
  let fromCurrent = 0;
  function take(name: "current" | "earlier"): string {
    const pool = pools[name];
    if (pool.queue.length === 0) pool.queue = shuffled(pool.all, pick);
    return pool.queue.shift() as string;
  }
  return {
    deal(count: number): string[] {
      const out: string[] = [];
      for (let index = 0; index < count; index += 1) {
        const hasCurrent = pools.current.all.length > 0;
        const hasEarlier = pools.earlier.all.length > 0;
        if (!hasCurrent && !hasEarlier) break;
        // Ab tak ka hissa 55% se kam ho to apne level ka topic, warna pichle level ka.
        const wantCurrent = !hasEarlier || (hasCurrent && fromCurrent < Math.round((dealt + 1) * 0.55));
        out.push(take(wantCurrent ? "current" : "earlier"));
        if (wantCurrent) fromCurrent += 1;
        dealt += 1;
      }
      return out;
    },
  };
}

export type TopicDealer = ReturnType<typeof createTopicDealer>;
