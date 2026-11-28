/**
 * §W65 — 1Y BBTE aur 2Y BBTE par baqi Sets of Attestations (owner, 2026-11-28).
 *
 * Pehle dono par sirf (i) Board + Back Navttc + … + Mofa Saudi aur (ii) Board +
 * Current Navttc + … + Mofa Saudi the. Owner: Board + Navttc, Board + Navttc +
 * Mofa, Board — Navttc ke DONO formulas (Back = UV ibcc wala Roll Number
 * formula, Current = QR code ibcc wala); 2Y BBTE par izafi Board + QR code
 * ibcc + Mofa aur Board + QR code ibcc (owner: sirf QR). Dates ka formula wahi
 * jo system mein hai — date engine stepKeys par chalta hai (DAE 3Y BBTE
 * (iii)–(vii) jaisa).
 *
 * Idempotent: same steps wala set pehle se ho to skip. Commission rates
 * (DepartmentCommissionRule) NAHI banti — owner commission form se lagaye.
 *
 * Run:  npx tsx scripts/office-bbte-sets.ts          (sirf dikhata hai)
 *       npx tsx scripts/office-bbte-sets.ts --apply  (likhta hai + audit)
 */
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import type { AdminSession } from "../src/lib/auth";
import { logOfficeAction } from "../src/lib/office/audit";
import { addCategorySets, categorySetName, type NewCategorySet } from "../src/lib/office/category-sets";

const NAVTTC_SETS: NewCategorySet[] = [
  { roman: "iii", order: 3, stepKeys: ["BOARD", "BACK_NAVTTC", "SPECIAL_MOFA"] },
  { roman: "iv", order: 4, stepKeys: ["BOARD", "CURRENT_NAVTTC", "SPECIAL_MOFA"] },
  { roman: "v", order: 5, stepKeys: ["BOARD", "BACK_NAVTTC"] },
  { roman: "vi", order: 6, stepKeys: ["BOARD", "CURRENT_NAVTTC"] },
  { roman: "vii", order: 7, stepKeys: ["BOARD"] },
];

const PLAN: Array<{ category: string; sets: NewCategorySet[] }> = [
  { category: "1Y BBTE", sets: NAVTTC_SETS },
  {
    category: "2Y BBTE",
    sets: [
      ...NAVTTC_SETS,
      { roman: "viii", order: 8, stepKeys: ["BOARD", "QR_IBCC", "SPECIAL_MOFA"] },
      { roman: "ix", order: 9, stepKeys: ["BOARD", "QR_IBCC"] },
    ],
  },
];

const SYSTEM_SESSION = {
  adminId: "system-w65-sets",
  email: "system-w65-sets@local",
  name: "System (W65 sets)",
  role: "system",
  permissions: [],
} as unknown as AdminSession;

async function main() {
  const apply = process.argv.includes("--apply");
  const categories = await prisma.caseCategory.findMany({
    where: { name: { in: PLAN.map((row) => row.category) } },
    select: { id: true, name: true },
  });
  const missing = PLAN.filter((row) => !categories.some((category) => category.name === row.category));
  if (missing.length) throw new Error(`Category nahi mili: ${missing.map((row) => row.category).join(", ")}`);

  if (!apply) {
    for (const row of PLAN) {
      console.log(`\n# ${row.category} (dry run — likhne ke liye --apply)`);
      for (const set of row.sets) console.log(`  [${set.order}] ${categorySetName(set.roman, set.stepKeys)}`);
    }
    return;
  }

  // Ek transaction: dono categories ya koi nahi.
  const results = await prisma.$transaction(async (tx) => {
    const out: Array<{ categoryId: string; category: string; created: string[]; skipped: Array<{ name: string; existing: string; isActive: boolean }> }> = [];
    for (const row of PLAN) {
      const category = categories.find((item) => item.name === row.category)!;
      const result = await addCategorySets({ categoryId: category.id, sets: row.sets }, tx);
      out.push({ categoryId: category.id, category: row.category, ...result });
    }
    return out;
  }, { maxWait: 15000, timeout: 120000 }); // live DB (sin1) door hai — 5s default kam.

  for (const result of results) {
    console.log(`\n# ${result.category}`);
    for (const name of result.created) console.log(`  + ${name}`);
    for (const skip of result.skipped) console.log(`  = skip ${skip.name} (pehle se: ${skip.existing}${skip.isActive ? "" : ", band"})`);
    if (result.created.length) {
      await logOfficeAction(SYSTEM_SESSION, {
        action: "category.sets.add",
        entity: "CaseCategory",
        entityId: result.categoryId,
        after: { category: result.category, created: result.created, skipped: result.skipped.map((skip) => skip.name) },
      });
    }
  }
  console.log("\nSetup cache 60s mein khud taaza ho jati hai.");
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
