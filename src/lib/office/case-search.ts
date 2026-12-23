import type { Prisma } from "@prisma/client";
import { hasPermission, type AdminSession } from "@/lib/auth";
import { isDeptWorker } from "@/lib/office/case-access";
import { isFilingLimited } from "@/lib/office/workflow";

// §W68 (owner): cases search sirf case # / naam / Roll / Reg / phone tak nahi — case ki har likhi hui tafseel
// (address, category / technology, set, notes, services, attestations, courier / board / online number, label,
// office) se bhi case mil jaye. List mein wahi cheezen dikhti hain (sirf dhoondne ka dayra bara).
//
// - Har lafz alag se: "civil lahore" → woh case jis mein dono hon (kisi bhi khane mein).
// - Har user sirf woh khane dhoond sakta hai jo use waise bhi dikhte hain: filing ko paison / address / office
//   wali cheezen nahi; department worker ko address sirf courier permission ke saath; raqam ke remarks sirf unhein
//   jo raqam dekhte hain. Remarks (baat cheet) search mein nahi — un ke dekhne ke apne qaide hain (W62).

export const CASE_SEARCH_MAX_TERMS = 6;
const MAX_QUERY_LENGTH = 120;

export function caseSearchTerms(raw: string): string[] {
  const text = raw.slice(0, MAX_QUERY_LENGTH).trim();
  if (!text) return [];
  const seen = new Set<string>();
  const terms: string[] = [];
  for (const term of text.split(/\s+/)) {
    const key = term.toLowerCase();
    if (!term || seen.has(key)) continue;
    seen.add(key);
    terms.push(term);
    if (terms.length >= CASE_SEARCH_MAX_TERMS) break;
  }
  return terms;
}

export type CaseSearchScope = {
  // address (delivery) ke khane
  addresses: boolean;
  // agreed amount ke remarks (paison wali tafseel)
  moneyRemarks: boolean;
  // booking office ka naam
  office: boolean;
  // courier / board attestation number, attestations ke notes
  workDetails: boolean;
};

export function caseSearchScope(session: AdminSession): CaseSearchScope {
  if (isFilingLimited(session)) {
    return { addresses: false, moneyRemarks: false, office: false, workDetails: false };
  }
  if (isDeptWorker(session)) {
    return {
      addresses: hasPermission(session, "office:courier:write"),
      moneyRemarks: false,
      office: true,
      workDetails: true,
    };
  }
  return { addresses: true, moneyRemarks: true, office: true, workDetails: true };
}

function termWhere(term: string, scope: CaseSearchScope): Prisma.CaseWhereInput {
  const text = { contains: term, mode: "insensitive" as const };
  const or: Prisma.CaseWhereInput[] = [
    { caseNumber: text },
    { clientName: text },
    { rollNumber: text },
    { registrationNumber: text },
    { onlineVerificationNumber: text },
    { customLabel: text },
    { notes: text },
    { contacts: { some: { phone: { contains: term } } } },
    // Category = program / technology (maslan "DAE Civil"), set of attestations ka naam.
    { category: { is: { name: text } } },
    { set: { is: { name: text } } },
    // Extra services: naam / apna naam / remarks.
    { services: { some: { OR: [{ name: text }, { customName: text }, { remarks: text }] } } },
    // Attestations: kis jagah ki (maslan "Mofa", "IBCC").
    { attestations: { some: { attestationType: { is: { name: text } } } } },
  ];
  if (scope.workDetails) {
    or.push(
      { courierNumber: text },
      { boardAttestationNumber: text },
      { contacts: { some: { label: text } } },
      { attestations: { some: { notes: text } } }
    );
  }
  if (scope.addresses) {
    or.push({ addresses: { some: { OR: [{ address: text }, { label: text }] } } });
  }
  if (scope.moneyRemarks) or.push({ agreedAmountRemarks: text });
  if (scope.office) or.push({ bookingOffice: { is: { name: text } } });
  return { OR: or };
}

// Khali / sirf spaces → null (koi filter nahi).
export function caseSearchWhere(raw: string, session: AdminSession): Prisma.CaseWhereInput | null {
  const terms = caseSearchTerms(raw);
  if (terms.length === 0) return null;
  const scope = caseSearchScope(session);
  return { AND: terms.map((term) => termWhere(term, scope)) };
}
