// Kabiliq Test — har technology ka course outline (sirf topics, 5 level, teeno zabanen) project ki apni AI
// (Admin → Settings → AI bot: provider / model / key, live SiteSettings se sirf PARHI jati hai, kabhi print nahi hoti)
// se likhwata hai aur `src/lib/ai-test/outlines.json` mein jorta hai. Har jawab ki jaanch: 5 level, har level 5–9 topics,
// teeno zabanon mein barabar ginti, koi topic dohraya nahi (kisi neeche wale level ka bhi nahi), lambai munasib.
//
//   npx tsx --env-file=.env scripts/kabiliq-outlines/generate.ts --limit 3        ← pehle 3 (aazmaish)
//   npx tsx --env-file=.env scripts/kabiliq-outlines/generate.ts                  ← jo baqi hain (dobara chalayein to wahin se)
//   npx tsx --env-file=.env scripts/kabiliq-outlines/generate.ts --only civil-technology --force   ← ek dobara
//
// Tafseel: scripts/kabiliq-outlines/README.md

import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { callBotJson } from "@/lib/bot-ai";
import { outlineKey } from "@/lib/ai-test/outline-key";
import { CATALOG, GROUPS } from "../kabiliq-catalog/data";
import {
  OUTLINE_LEVELS,
  serializeOutlines,
  validateOutline,
  type OutlineEntry,
  type OutlineFile,
} from "@/lib/ai-test/outline-shape";

const FILE = path.join(process.cwd(), "src/lib/ai-test/outlines.json");
const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const value = (name: string) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
const LIMIT = Number(value("--limit") || 0);
const ONLY = (value("--only") || "").split(",").map((item) => item.trim()).filter(Boolean);
const FORCE = flag("--force");
const CONCURRENCY = Math.max(1, Math.min(10, Number(value("--concurrency") || 6)));

type Course = {
  key: string;
  name: { en: string; ur: string; ar: string };
  programs: string[];
  groups: string[];
  field: "technical" | "medical";
  topics: string;
};

function collectCourses(): Course[] {
  const byKey = new Map<string, Course>();
  for (const program of CATALOG) {
    for (const trade of program.trades) {
      const key = outlineKey(trade.en);
      const course =
        byKey.get(key) ||
        ({
          key,
          name: { en: trade.en.replace(/\s*\([^)]*\)\s*/g, " ").trim(), ur: trade.ur, ar: trade.ar },
          programs: [],
          groups: [],
          field: program.field,
          topics: "",
        } satisfies Course);
      if (!course.programs.includes(program.en)) course.programs.push(program.en);
      const group = trade.group ? GROUPS[trade.group]?.en : "";
      if (group && !course.groups.includes(group)) course.groups.push(group);
      if (trade.topics && !course.topics) course.topics = trade.topics;
      byKey.set(key, course);
    }
  }
  return [...byKey.values()];
}

const SYSTEM = [
  "You are a senior curriculum designer for technical, vocational and medical / allied-health education in Pakistan:",
  "the DAE and diploma syllabi of the boards of technical education (BBTE, PBTE, KPBTE, SBTE), TEVTA / NAVTTC courses,",
  "and the syllabi of the provincial Medical Faculties (BMFQ, PMF). You write accurate, standard course outlines that",
  "Pakistani teachers of the subject would recognise. You never invent topics that are not really taught or practised.",
  "Reply with exactly one JSON object and nothing else (no markdown, no comments).",
].join(" ");

function prompt(course: Course) {
  return [
    `Course / technology: ${course.name.en}`,
    `Offered as: ${course.programs.join("; ")}${course.groups.length ? ` (field: ${course.groups.join("; ")})` : ""}`,
    course.topics ? `Official skills taught (Medical Faculty): ${course.topics}` : "",
    "",
    "Write the COURSE OUTLINE of this technology as 5 cumulative levels of a skills assessment:",
    "Level 1 (Beginner): basic terms, common tools / instruments / equipment, materials, basic safety and simple hands-on practice — a 3–6 month short course.",
    "Level 2 (Elementary): fundamentals of the first-year diploma syllabus — basic principles, units, simple procedures.",
    "Level 3 (Intermediate): second-year diploma — working principles, standard procedures, calculations, common faults.",
    "Level 4 (Advanced): final-year / completed diploma — applied methods, systems, testing, troubleshooting, standards and quality.",
    "Level 5 (Expert): experienced professional — planning, design / analysis decisions, advanced troubleshooting, supervision and management of the work.",
    "",
    "Rules:",
    "- Topics only: short noun phrases of 2–8 words. No descriptions, explanations, numbering or examples.",
    "- 6 to 8 topics per level.",
    "- Every level adds NEW topics only. Never repeat (or reword) a topic of a lower level — a higher level automatically includes all lower levels.",
    "- Only what is really taught or practised in Pakistan for this technology, with correct technical names; cover theory, practical / workplace skills and safety.",
    "- Give every topic in English, in Urdu (Urdu script; keep the technical terms Pakistani students actually use, e.g. AutoCAD, PLC, ECG, in their common Urdu-script or English form) and in Arabic (Modern Standard Arabic; keep standard abbreviations).",
    "- The three lists of a level must have the same number of topics in the same order (item 1 = item 1).",
    "",
    'JSON shape (exactly 5 items in "levels", level 1 first):',
    '{"levels":[{"en":["..."],"ur":["..."],"ar":["..."]}]}',
  ]
    .filter((line, index, all) => line || all[index - 1])
    .join("\n");
}

function extractJson(raw: string): unknown {
  const text = raw.replace(/```(?:json)?/gi, "").trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("JSON nahi mila");
  return JSON.parse(text.slice(start, end + 1));
}

function readFile(): OutlineFile {
  if (!existsSync(FILE)) return { version: 1, generatedAt: "", model: "", outlines: {} };
  return JSON.parse(readFileSync(FILE, "utf8")) as OutlineFile;
}

// Windows par koi doosra program (editor / tsc / dev server) file parh raha ho to rename "EPERM" deta hai — thori der
// baad dobara (warna poora kaam ruk jata).
function saveFile(file: OutlineFile) {
  const tmp = `${FILE}.tmp`;
  writeFileSync(tmp, serializeOutlines(file), "utf8");
  for (let tryNo = 0; ; tryNo += 1) {
    try {
      renameSync(tmp, FILE);
      return;
    } catch (error) {
      if (tryNo >= 20) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
    }
  }
}

async function main() {
  const settings = await prisma.siteSettings.findUnique({ where: { id: "site" } });
  if (!settings?.botApiKey?.trim() || !settings.botModel?.trim()) throw new Error("AI key / model set nahi (Admin → Settings → AI bot)");
  console.log(`AI: ${settings.botProvider} / ${settings.botModel}`);

  const file = readFile();
  let courses = collectCourses();
  console.log(`Catalog: ${courses.length} alag courses; file mein pehle se: ${Object.keys(file.outlines).length}`);
  if (ONLY.length) courses = courses.filter((course) => ONLY.includes(course.key));
  if (!FORCE) courses = courses.filter((course) => !file.outlines[course.key]);
  if (LIMIT > 0) courses = courses.slice(0, LIMIT);
  console.log(`Ab likhne hain: ${courses.length} (ek waqt mein ${CONCURRENCY})`);

  let done = 0;
  let failed = 0;
  const failures: string[] = [];
  const queue = [...courses];

  async function worker() {
    while (queue.length > 0) {
      const course = queue.shift()!;
      let entry: OutlineEntry | null = null;
      let lastError = "";
      for (let tryNo = 0; tryNo < 3 && !entry; tryNo += 1) {
        try {
          const raw = await callBotJson(settings!, SYSTEM, prompt(course), '{"levels"', 5000, 90_000, { noThinking: true });
          const data = extractJson(raw) as { levels?: unknown };
          entry = validateOutline({ name: course.name, field: course.field, levels: data.levels });
        } catch (error) {
          lastError = error instanceof Error ? error.message : String(error);
        }
      }
      if (entry) {
        file.outlines[course.key] = entry;
        file.generatedAt = new Date().toISOString();
        file.model = `${settings!.botProvider} / ${settings!.botModel}`;
        saveFile(file);
        done += 1;
        const counts = entry.levels.map((level) => level.en.length).join("+");
        console.log(`✓ ${done + failed}/${courses.length} ${course.key} (${counts})`);
      } else {
        failed += 1;
        failures.push(`${course.key}: ${lastError.slice(0, 160)}`);
        console.log(`✗ ${done + failed}/${courses.length} ${course.key} — ${lastError.slice(0, 160)}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  console.log(`\nMukammal: ${done} likhe, ${failed} nakaam. File mein kul: ${Object.keys(file.outlines).length} / levels ${OUTLINE_LEVELS}`);
  if (failures.length) console.log(`Nakaam:\n- ${failures.join("\n- ")}`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
