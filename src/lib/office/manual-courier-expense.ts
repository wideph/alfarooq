import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { parsePermissions, type AdminSession } from "@/lib/auth";
import { syncCommissionExpenseDeductions } from "@/lib/office/expense-deduction";
import {
  BYKEA_EXPENSE_KIND,
  COURIER_EXPENSE_KIND,
  DEPT_BYKEA_EXPENSE_CATEGORY,
  DEPT_COURIER_EXPENSE_CATEGORY,
} from "@/lib/office/dept-expenses";

// §W67 (BR35) — super admin ka MANUAL courier kharcha. Kuch cases system mein
// nahi hote magar courier department un ka courier karta hai — us ka kharcha
// kisi case se minus nahi ho sakta. Admin ek entry mein do raqamein daalta hai
// (wajah lazmi), courier user chun kar (jis ne jeb se diya):
//   Courier → us user ka "Courier kharcha" hisaab (Admin se wasooli baqi +)
//   Bykea   → us user ka "Other expenses" hisaab (BR23 jaisa)
// Case NA chuna ho: CompanyExpense (DEPT_COURIER / DEPT_BYKEA, paidByAdminId =
//   user) — sirf admin profit se minus, kisi office / case par nahi.
// Case chuna ho (maslan ek case ka dobara courier): us case ka CaseExpense
//   (kind COURIER / BYKEA, paidByAdminId = user) — manzoor shuda department
//   kharche jaisa: commission office ka rule (syncCommissionExpenseDeductions)
//   aur partner pool (caller after() mein syncProfitShare) pehle wale formula se.

export const MANUAL_EXPENSE_PREFIX = "Admin (manual)";

export class ManualExpenseError extends Error {}

type CourierUser = { adminId: string; name: string; role: string };

// Courier department ke users: role "courier" ya courier ki write permission
// (super admin nahi — us ka apna kharcha wapsi wala nahi).
export async function courierDeptUsers(): Promise<CourierUser[]> {
  const users = await prisma.admin.findMany({
    where: { isActive: true, role: { not: "admin" } },
    select: { id: true, name: true, role: true, permissions: true },
    orderBy: { name: "asc" },
  });
  return users
    .filter((user) => user.role === "courier" || parsePermissions(user.permissions).includes("office:courier:write"))
    .map((user) => ({ adminId: user.id, name: user.name, role: user.role }));
}

export type ManualCourierExpenseInput = {
  adminId: string;
  courierAmount: Prisma.Decimal;
  bykeaAmount: Prisma.Decimal;
  reason: string;
  expenseDate: Date;
  caseId?: string | null;
};

export async function addManualCourierExpense(session: AdminSession, input: ManualCourierExpenseInput) {
  if (session.role !== "admin") throw new ManualExpenseError("Manual courier kharcha sirf super admin daal sakta hai");
  if (!input.reason.trim()) throw new ManualExpenseError("Wajah lazmi hai — kis case / kaam ka courier tha?");
  const parts = [
    { kind: COURIER_EXPENSE_KIND, label: "Courier", amount: input.courierAmount, category: DEPT_COURIER_EXPENSE_CATEGORY },
    { kind: BYKEA_EXPENSE_KIND, label: "Bykea", amount: input.bykeaAmount, category: DEPT_BYKEA_EXPENSE_CATEGORY },
  ].filter((part) => part.amount.greaterThan(0));
  if (parts.length === 0) throw new ManualExpenseError("Courier ya Bykea ki raqam likhein (0 se zyada)");

  const users = await courierDeptUsers();
  const user = users.find((row) => row.adminId === input.adminId);
  if (!user) throw new ManualExpenseError("Courier department ka user chunein");

  return prisma.$transaction(async (tx) => {
    const kase = input.caseId
      ? await tx.case.findUnique({ where: { id: input.caseId }, select: { id: true, caseNumber: true, bookingOfficeId: true } })
      : null;
    if (input.caseId && !kase) throw new ManualExpenseError("Case nahi mila");

    const rows: Array<{ id: string; kind: string; amount: Prisma.Decimal; target: "case" | "company" }> = [];
    for (const part of parts) {
      const description = `${MANUAL_EXPENSE_PREFIX} · ${part.label}: ${input.reason}`.slice(0, 300);
      if (kase) {
        const expense = await tx.caseExpense.create({
          data: {
            caseId: kase.id,
            amount: part.amount,
            description,
            expenseDate: input.expenseDate,
            kind: part.kind,
            paidByAdminId: user.adminId,
            createdById: session.adminId,
          },
        });
        rows.push({ id: expense.id, kind: part.kind, amount: part.amount, target: "case" });
      } else {
        const expense = await tx.companyExpense.create({
          data: {
            amount: part.amount,
            description,
            category: part.category,
            expenseDate: input.expenseDate,
            paidByAdminId: user.adminId,
            createdById: session.adminId,
          },
        });
        rows.push({ id: expense.id, kind: part.kind, amount: part.amount, target: "company" });
      }
    }
    // Commission office: case ke rule / admin % se member par minus (pehle wala formula).
    if (kase) await syncCommissionExpenseDeductions(kase.id, session.adminId, tx);
    return { user, caseId: kase?.id ?? null, caseNumber: kase?.caseNumber ?? null, rows };
  }, { maxWait: 10000, timeout: 30000 });
}
