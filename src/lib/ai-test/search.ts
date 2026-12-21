// "Apna shoba talash karein" ki talash — sirf hisaab (database / React nahi), is liye test script bhi chala sakta hai.

export type FinderProgram = { id: string; name: string; en: string; medical: boolean };
// [id, naam, English naam ("" = naam hi English hai), program ka number]
export type FinderTrade = readonly [string, string, string, number];
export type FinderData = { programs: FinderProgram[]; trades: FinderTrade[] };
export type FinderHit = { id: string; name: string; en: string; program: FinderProgram };

// Likhai ke farq mita dena: bare / chhote huroof, zer-zabar, aur Urdu / Arabic keyboard ke mukhtalif huroof
// (ي / ی، ك / ک، ه / ہ / ة، أ / إ / آ → ا) — taake "فني" aur "فنی" dono se mile.
export function normalizeSearch(value: string): string {
  return (value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ًͯ-ٰٟـ]/g, "")
    .replace(/[يىئ]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[ةهھۃ]/g, "ہ")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export type FinderIndex = Array<{ hit: FinderHit; name: string; all: string }>;

export function buildFinderIndex(data: FinderData): FinderIndex {
  return data.trades
    .map(([id, name, en, programIndex]) => {
      const program = data.programs[programIndex];
      if (!program) return null;
      const title = normalizeSearch(`${name} ${en}`);
      return { hit: { id, name, en, program }, name: title, all: `${title} ${normalizeSearch(`${program.name} ${program.en}`)}` };
    })
    .filter((item): item is FinderIndex[number] => item !== null);
}

// Har lafz ka milna zaroori. Tarteeb: naam isi lafz se shuru ho > naam ka koi lafz is se shuru ho > kahin bhi ho;
// barabar hon to catalog ki apni tarteeb.
export function searchFinder(index: FinderIndex, query: string, limit = 8): FinderHit[] {
  const words = normalizeSearch(query).split(" ").filter(Boolean);
  if (words.length === 0) return [];
  const scored: Array<{ hit: FinderHit; score: number; order: number }> = [];
  index.forEach((item, order) => {
    let score = 0;
    for (const word of words) {
      if (!item.all.includes(word)) return;
      if (item.name.startsWith(word)) score += 4;
      else if (item.name.includes(` ${word}`)) score += 3;
      else if (item.name.includes(word)) score += 2;
      else score += 1;
    }
    scored.push({ hit: item.hit, score, order });
  });
  scored.sort((a, b) => b.score - a.score || a.order - b.order);
  return scored.slice(0, limit).map((item) => item.hit);
}

export function countFinder(index: FinderIndex, query: string): number {
  const words = normalizeSearch(query).split(" ").filter(Boolean);
  if (words.length === 0) return 0;
  return index.reduce((sum, item) => sum + (words.every((word) => item.all.includes(word)) ? 1 : 0), 0);
}
