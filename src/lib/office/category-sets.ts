import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type Db = Prisma.TransactionClient | typeof prisma;

// §W42 — ek category ke Sets of Attestations (naam, order, steps — stepKey /
// label / order) doosri category par copy. Sets pehle sirf seed script se bante
// the; Setup se nayi category (maslan "Medical Bmfq 2Y") banti to us par koi set
// hi nahi hota tha aur case par "Set of Attestations" dikhta hi nahi tha. Date
// engine stepKeys par chalta hai (BMFQ_VERIFICATION → medical formula), is liye
// same steps = same dates ka formula. Target par usi naam ka set ho to skip.
export async function copyCategorySets(
  input: { fromCategoryId: string; toCategoryId: string },
  db: Db = prisma
): Promise<{ created: string[]; skipped: string[] }> {
  if (input.fromCategoryId === input.toCategoryId) throw new Error("Dono categories ek hi hain");
  const [source, target] = await Promise.all([
    db.categorySet.findMany({
      where: { categoryId: input.fromCategoryId, isActive: true },
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: { steps: { orderBy: { order: "asc" } } },
    }),
    db.categorySet.findMany({ where: { categoryId: input.toCategoryId }, select: { name: true } }),
  ]);
  if (source.length === 0) throw new Error("Jis category se copy karna hai us par koi set nahi");
  const existing = new Set(target.map((set) => set.name));
  const created: string[] = [];
  const skipped: string[] = [];
  for (const set of source) {
    if (existing.has(set.name)) {
      skipped.push(set.name);
      continue;
    }
    await db.categorySet.create({
      data: {
        categoryId: input.toCategoryId,
        name: set.name,
        order: set.order,
        isActive: true,
        steps: { create: set.steps.map((step) => ({ stepKey: step.stepKey, label: step.label, order: step.order })) },
      },
    });
    created.push(set.name);
  }
  return { created, skipped };
}

// §W65 — set step labels. Date engine step ke LABEL se AttestationType upsert
// karta hai (generateSetDates), is liye spelling bilkul live types jaisi.
export const SET_STEP_LABELS: Record<string, string> = {
  BOARD: "Board",
  UV_IBCC: "UV ibcc",
  QR_IBCC: "QR code ibcc",
  SPECIAL_MOFA: "Special Mofa",
  SAUDI_EMBASSY: "Saudi Embassy",
  MOFA_SAUDI: "Mofa Saudi",
  BACK_NAVTTC: "Back Navttc",
  CURRENT_NAVTTC: "Current Navttc",
  BMFQ_VERIFICATION: "bmfq verification",
  MOH_ATTESTATION: "MoH attestation",
  CPLS_ATTESTATION: "CPLS attestation",
  APAC_ATTESTATION: "APAC attestation",
  NAVTTC: "Navttc",
};

// Seed jaisa naam: "Set of Attestations (iii): Board + Back Navttc + Special Mofa".
export function categorySetName(roman: string, stepKeys: string[]): string {
  return `Set of Attestations (${roman}): ${stepKeys.map((key) => SET_STEP_LABELS[key] ?? key).join(" + ")}`;
}

function stepSignature(stepKeys: string[]): string {
  return stepKeys.map((key) => (key === "MOFA_SAUD" ? "MOFA_SAUDI" : key)).join("+");
}

export type NewCategorySet = { roman: string; order: number; stepKeys: string[] };

// §W65 — category par naye Sets of Attestations (steps ke saath). Idempotent:
// jis set ke bilkul yehi steps (isi tarteeb mein) pehle se hon — naam kuch bhi
// ho, active ya band — wo dobara nahi banta. Usi naam ka set doosre steps ke
// saath ho to error (chupke se kuch nahi badalta). Dates ka formula stepKeys se
// (date-engine.ts) — maslan BACK_NAVTTC = UV ibcc wala Roll Number formula,
// CURRENT_NAVTTC = QR code ibcc wala.
export async function addCategorySets(
  input: { categoryId: string; sets: NewCategorySet[] },
  db: Db = prisma
): Promise<{ created: string[]; skipped: Array<{ name: string; existing: string; isActive: boolean }> }> {
  for (const set of input.sets) {
    const unknown = set.stepKeys.filter((key) => !SET_STEP_LABELS[key]);
    if (set.stepKeys.length === 0 || unknown.length > 0) {
      throw new Error(`Ghalat steps: ${unknown.join(", ") || "khali"}`);
    }
  }
  const existing = await db.categorySet.findMany({
    where: { categoryId: input.categoryId },
    include: { steps: { orderBy: { order: "asc" } } },
  });
  const bySignature = new Map(existing.map((set) => [stepSignature(set.steps.map((step) => step.stepKey)), set]));
  const byName = new Map(existing.map((set) => [set.name, set]));
  const created: string[] = [];
  const skipped: Array<{ name: string; existing: string; isActive: boolean }> = [];
  for (const def of input.sets) {
    const name = categorySetName(def.roman, def.stepKeys);
    const same = bySignature.get(stepSignature(def.stepKeys));
    if (same) {
      skipped.push({ name, existing: same.name, isActive: same.isActive });
      continue;
    }
    if (byName.has(name)) throw new Error(`"${name}" naam ka set doosre steps ke saath pehle se hai`);
    const row = await db.categorySet.create({
      data: {
        categoryId: input.categoryId,
        name,
        order: def.order,
        isActive: true,
        steps: {
          create: def.stepKeys.map((stepKey, index) => ({ stepKey, label: SET_STEP_LABELS[stepKey], order: index + 1 })),
        },
      },
      include: { steps: true },
    });
    bySignature.set(stepSignature(def.stepKeys), row);
    byName.set(name, row);
    created.push(name);
  }
  return { created, skipped };
}
