// Outlines ki jaanch: catalog ke har course ka outline maujood aur durust (validateOutline) hai?
//   ./node_modules/.bin/tsx scripts/kabiliq-outlines/check.ts
// Kami ho to: npx tsx --env-file=.env scripts/kabiliq-outlines/generate.ts   (sirf baqi likhta hai)
import { readFileSync } from "node:fs";
import path from "node:path";
import { outlineKey } from "../../src/lib/ai-test/outline-key";
import { validateOutline, type OutlineFile } from "../../src/lib/ai-test/outline-shape";
import { CATALOG } from "../kabiliq-catalog/data";

const file = JSON.parse(readFileSync(path.join(process.cwd(), "src/lib/ai-test/outlines.json"), "utf8")) as OutlineFile;
const keys = [...new Set(CATALOG.flatMap((program) => program.trades.map((trade) => outlineKey(trade.en))))];
const missing = keys.filter((key) => !file.outlines[key]);
const extra = Object.keys(file.outlines).filter((key) => !keys.includes(key));
let invalid = 0;
const sizes = new Map<number, number>();
for (const [key, entry] of Object.entries(file.outlines)) {
  try {
    const clean = validateOutline(entry);
    // Ek level mein ek hi zaban ka topic do baar (masalan tarjume mein do mukhtalif topic ek jaise ho gaye) — ghalat.
    clean.levels.forEach((level, index) => {
      for (const locale of ["en", "ur", "ar"] as const) {
        const list = level[locale];
        if (new Set(list).size !== list.length) throw new Error(`level ${index + 1} (${locale}): ek topic do baar`);
      }
    });
    const total = clean.levels.reduce((sum, level) => sum + level.en.length, 0);
    sizes.set(total, (sizes.get(total) || 0) + 1);
    if (JSON.stringify(clean) !== JSON.stringify(entry)) console.log(`~ ${key}: jaanch ke baad farq (saaf karna behtar)`);
  } catch (error) {
    invalid += 1;
    console.log(`✗ ${key}: ${error instanceof Error ? error.message : error}`);
  }
}
console.log(
  `catalog: ${keys.length}, file: ${Object.keys(file.outlines).length}, missing: ${missing.length}, extra: ${extra.length}, invalid: ${invalid}`
);
console.log("topics per course:", [...sizes.entries()].sort((a, b) => a[0] - b[0]).map(([size, count]) => `${size}×${count}`).join(", "));
if (missing.length) console.log("missing:", missing.join(","));
if (extra.length) console.log("extra:", extra.join(","));
process.exit(missing.length || invalid ? 1 : 0);
