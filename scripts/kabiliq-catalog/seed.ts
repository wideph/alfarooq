// Kabiliq Test ka catalog (data.ts) database mein dalta hai — bar bar chalaya ja sakta hai (idempotent):
//   • jo program / technology pehle se hai (naam se milaya jata hai) us ka naam, tarjuma, chalu / band nahi chhera jata;
//     sirf jo kami ho woh poori hoti hai (khali tarjuma, zeli group, AI ke topics, tarteeb);
//   • jo nahi hai woh banta hai; kuch delete nahi hota.
//
//   npx tsx --env-file=.env scripts/kabiliq-catalog/seed.ts            ← sirf dikhata hai kya hoga (dry run)
//   npx tsx --env-file=.env scripts/kabiliq-catalog/seed.ts --apply    ← database mein likhta hai
//
// Tafseel: scripts/kabiliq-catalog/README.md

import { prisma } from "@/lib/prisma";
import { CATALOG, GROUPS, catalogTotals, normalizeName, type SeedProgram, type SeedTrade } from "./data";

const APPLY = process.argv.includes("--apply");
const LOCALES = ["en", "ur", "ar"] as const;

type Json = Record<string, unknown>;

function asObject(value: unknown): Json {
  return value && typeof value === "object" && !Array.isArray(value) ? { ...(value as Json) } : {};
}

function entry(i18n: Json, locale: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(asObject(i18n[locale]))) {
    if (typeof value === "string" && value.trim()) result[key] = value.trim();
  }
  return result;
}

function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

// Program ka i18n: maujood naam waise hi; khali ho to data wala. Medical ka nishan sirf lagta hai, hat-ta nahi.
function programI18n(current: unknown, program: SeedProgram): Json {
  const next = asObject(current);
  for (const locale of LOCALES) {
    const item = entry(next, locale);
    if (!item.name) item.name = program[locale];
    next[locale] = item;
  }
  if (program.field === "medical") next.field = "medical";
  return next;
}

// Technology ka i18n: naam (maujood ho to wahi, siwaye purane tarjume ke jo data mein "replace" hai) + zeli group.
function tradeI18n(current: unknown, trade: SeedTrade): Json {
  const next = asObject(current);
  const group = trade.group ? GROUPS[trade.group] : undefined;
  if (trade.group && !group) throw new Error(`Group nahi mila: ${trade.group}`);
  for (const locale of LOCALES) {
    const item = entry(next, locale);
    const outdated = locale !== "en" && trade.replace?.[locale] && item.name === trade.replace[locale];
    if (!item.name || outdated) item.name = trade[locale];
    if (group) item.group = group[locale];
    next[locale] = item;
  }
  return next;
}

function databaseLabel() {
  try {
    const url = new URL(process.env.DATABASE_URL || "");
    return `${url.hostname}:${url.port || "5432"}${url.pathname}`;
  } catch {
    return "(DATABASE_URL nahi mila)";
  }
}

async function main() {
  const totals = catalogTotals();
  console.log(`Catalog: ${totals.programs} programs, ${totals.trades} technologies (BBTE ${totals.bbte} + BMFQ ${totals.bmfq})`);
  console.log(`Database: ${databaseLabel()}  —  ${APPLY ? "LIKH RAHA HAI (--apply)" : "dry run (kuch nahi likha jayega)"}`);

  const existing = await prisma.aiTestDiplomaType.findMany({ include: { technologies: true } });
  const stats = { programsNew: 0, programsUpdated: 0, tradesNew: 0, tradesUpdated: 0, tradesSame: 0 };

  for (const [index, program] of CATALOG.entries()) {
    const keys = new Set([program.en, ...(program.match || [])].map(normalizeName));
    let row = existing.find((item) => keys.has(normalizeName(item.name)) || keys.has(normalizeName(entry(asObject(item.i18n), "en").name || "")));
    const sortOrder = (index + 1) * 10;

    if (!row) {
      stats.programsNew += 1;
      const data = { name: program.en, i18n: programI18n({}, program) as object, sortOrder };
      if (APPLY) {
        const created = await prisma.aiTestDiplomaType.create({ data });
        row = { ...created, technologies: [] };
      }
    } else {
      const i18n = programI18n(row.i18n, program);
      if (!same(i18n, row.i18n) || row.sortOrder !== sortOrder) {
        stats.programsUpdated += 1;
        if (APPLY) await prisma.aiTestDiplomaType.update({ where: { id: row.id }, data: { i18n: i18n as object, sortOrder } });
      }
    }

    const current = row?.technologies || [];
    const byName = new Map<string, (typeof current)[number]>();
    for (const tech of current) {
      byName.set(normalizeName(tech.name), tech);
      const english = entry(asObject(tech.i18n), "en").name;
      if (english && !byName.has(normalizeName(english))) byName.set(normalizeName(english), tech);
    }

    const fresh: Array<{ diplomaTypeId: string; name: string; i18n: object; aiTopics: string; sortOrder: number }> = [];
    let added = 0;
    let updated = 0;
    for (const [position, trade] of program.trades.entries()) {
      const tech = byName.get(normalizeName(trade.en));
      const order = position + 1;
      if (!tech) {
        added += 1;
        if (row) fresh.push({ diplomaTypeId: row.id, name: trade.en, i18n: tradeI18n({}, trade) as object, aiTopics: trade.topics || "", sortOrder: order });
        continue;
      }
      const i18n = tradeI18n(tech.i18n, trade);
      const aiTopics = tech.aiTopics.trim() ? tech.aiTopics : trade.topics || "";
      if (same(i18n, tech.i18n) && aiTopics === tech.aiTopics && tech.sortOrder === order) {
        stats.tradesSame += 1;
        continue;
      }
      updated += 1;
      if (APPLY) await prisma.aiTestTechnology.update({ where: { id: tech.id }, data: { i18n: i18n as object, aiTopics, sortOrder: order } });
    }
    if (APPLY && fresh.length > 0) await prisma.aiTestTechnology.createMany({ data: fresh });
    stats.tradesNew += added;
    stats.tradesUpdated += updated;
    console.log(
      `  ${row ? (existing.includes(row as (typeof existing)[number]) ? "maujood" : "naya   ") : "naya   "}  ${program.en.padEnd(42)} ${String(program.trades.length).padStart(3)} technologies  (+${added} nayi, ${updated} update)`
    );
  }

  console.log(
    `\nKhulasa: programs +${stats.programsNew} naye, ${stats.programsUpdated} update · technologies +${stats.tradesNew} nayi, ${stats.tradesUpdated} update, ${stats.tradesSame} pehle jaisi`
  );
  if (!APPLY) console.log("Dry run tha — likhne ke liye --apply ke saath chalayein.");
  else {
    const [programs, trades] = await Promise.all([prisma.aiTestDiplomaType.count(), prisma.aiTestTechnology.count()]);
    console.log(`Database mein ab: ${programs} programs, ${trades} technologies.`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
