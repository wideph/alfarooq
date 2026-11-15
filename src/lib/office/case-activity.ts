import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { STATUS_LABELS } from "@/lib/office/labels";

// §W64 — cases list ka "Last activity": case par aakhri user kaam (kya + kab).
// Har mutating office API logOfficeAction (BR9) se audit likhta hai — wahin
// se ye bhi update hota hai, is liye koi route chhoot nahi sakta. List isi
// waqt se tarteeb (naya kaam wala case upar). Purane cases migration wave64 ne
// audit history se bhare.

type Db = Prisma.TransactionClient | typeof prisma;

// Ye kaam "activity" nahi (case kholna, apni inbox, naakam upload, …).
const NOT_ACTIVITY = new Set([
  "case.read",
  "client.error",
  "case.remark.done",
  "case.file.upload.failed",
  "case.file.upload.fallback",
  "dates.recheck",
]);

const DEPT_LABELS: Record<string, string> = {
  FILING: "Filing",
  PRINTING: "Printing",
  ATTESTATION: "Attestation",
  COURIER: "Courier",
  STICKER: "Sticker",
};

function objectOf(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function stringOf(value: unknown): string | null {
  return typeof value === "string" && value ? value : null;
}

/**
 * Action → saaf label. money = paise se mutaliq kaam (department / filing
 * walon ko label ki jagah sirf "Update" dikhta hai).
 */
export function caseActivityLabel(action: string | null | undefined, detail: string | null | undefined): { label: string; money: boolean } {
  const a = action || "";
  const d = detail || "";
  switch (a) {
    case "case.create":
      return { label: "Case bana", money: false };
    case "case.update":
      return { label: "Case edit hua", money: false };
    case "case.status":
      return { label: d ? `Status: ${STATUS_LABELS[d] ?? d}` : "Status badla", money: false };
    case "case.set":
      return { label: "Set of Attestations chuna", money: false };
    case "case.set.clear":
      return { label: "Set of Attestations hataya", money: false };
    case "case.generate-dates":
      return { label: "Attestation dates bani", money: false };
    case "case.attestation.add":
      return { label: "Attestation add hui", money: false };
    case "case.attestation.remove":
      return { label: "Attestation hatai", money: false };
    case "case.attestation.update":
      return {
        label: d === "DONE" ? "Attestation done" : d === "IN_PROGRESS" ? "Attestation shuru" : "Attestation update",
        money: false,
      };
    case "case.attestations.complete-all":
      return { label: "Attestation complete", money: false };
    case "case.file.upload":
      return { label: `File upload${DEPT_LABELS[d] ? ` (${DEPT_LABELS[d]})` : ""}`, money: false };
    case "case.file.delete":
      return { label: "File delete hui", money: false };
    case "case.remark.create":
      return { label: "Naya remark", money: false };
    case "case.contact.add":
      return { label: "Contact add", money: false };
    case "case.contact.remove":
      return { label: "Contact hataya", money: false };
    case "case.address.add":
      return { label: "Address add", money: false };
    case "case.address.remove":
      return { label: "Address hataya", money: false };
    case "case.service.book":
      return { label: "Extra service lagi", money: false };
    case "payment.create":
      return { label: "Payment add hui", money: true };
    case "payment.verify":
      return {
        label: d === "RECEIVED" ? "Payment receive hui" : d === "REJECTED" || d === "BOGUS" ? "Payment reject hui" : "Payment verify",
        money: true,
      };
    case "payment.delete":
      return { label: "Payment delete hui", money: true };
    case "discount.request":
      return { label: "Discount request", money: true };
    case "discount.accept":
      return { label: "Discount manzoor", money: true };
    case "discount.reject":
      return { label: "Discount reject", money: true };
    case "bonus.request":
      return { label: "Bonus request", money: true };
    case "bonus.accept":
      return { label: "Bonus manzoor", money: true };
    case "bonus.reject":
      return { label: "Bonus reject", money: true };
    case "case.commission":
      return { label: "Commission ka faisla", money: true };
    case "case.profit.finalize":
      return { label: "Profit finalize", money: true };
  }
  if (a.startsWith("case.service.")) return { label: "Extra service update", money: false };
  if (a.startsWith("case.remaining")) return { label: "Baqi raqam", money: true };
  if (a.startsWith("case.expense") || a.startsWith("dept.expense")) return { label: "Kharcha", money: true };
  return { label: "Update", money: false };
}

/** List row ke liye: { label, at } (limited = department / filing user). */
export function caseActivityView(
  item: { lastActivityAt?: Date | string | null; lastActivityAction?: string | null; lastActivityDetail?: string | null; createdAt?: Date | string | null },
  limited = false
) {
  const at = item.lastActivityAt ?? item.createdAt ?? null;
  const { label, money } = caseActivityLabel(item.lastActivityAction ?? (at ? "case.create" : null), item.lastActivityDetail);
  return { label: limited && money ? "Update" : label, at };
}

// Audit row se case id (entity "Case", after / before ka caseId, ya mutaliqa row).
async function caseIdOf(
  input: { entity: string; entityId: string; before?: unknown; after?: unknown },
  db: Db
): Promise<string | null> {
  if (input.entity === "Case" && input.entityId && input.entityId !== "all") return input.entityId;
  const fromJson = stringOf(objectOf(input.after)?.caseId) ?? stringOf(objectOf(input.before)?.caseId);
  if (fromJson) return fromJson;
  switch (input.entity) {
    case "Payment":
      return (await db.payment.findUnique({ where: { id: input.entityId }, select: { caseId: true } }))?.caseId ?? null;
    case "DiscountRequest":
      return (await db.discountRequest.findUnique({ where: { id: input.entityId }, select: { caseId: true } }))?.caseId ?? null;
    case "BonusRequest":
      return (await db.bonusRequest.findUnique({ where: { id: input.entityId }, select: { caseId: true } }))?.caseId ?? null;
    case "DeptExpenseRequest":
      return (await db.deptExpenseRequest.findUnique({ where: { id: input.entityId }, select: { caseId: true } }))?.caseId ?? null;
    default:
      return null;
  }
}

/** Audit ke saath case ki aakhri activity (logOfficeAction se). Kabhi throw nahi karta. */
export async function touchCaseActivity(
  input: { action: string; entity: string; entityId: string; before?: unknown; after?: unknown },
  db: Db = prisma
): Promise<void> {
  try {
    if (NOT_ACTIVITY.has(input.action) || input.action.startsWith("case.delete")) return;
    const caseId = await caseIdOf(input, db);
    if (!caseId) return;
    const after = objectOf(input.after);
    const detail = stringOf(after?.status) ?? stringOf(after?.department) ?? null;
    await db.case.updateMany({
      where: { id: caseId },
      data: { lastActivityAt: new Date(), lastActivityAction: input.action.slice(0, 80), lastActivityDetail: detail?.slice(0, 80) ?? null },
    });
  } catch (error) {
    console.error("[office] case activity update fail", error);
  }
}
