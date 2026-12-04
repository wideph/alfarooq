import { NextRequest, NextResponse, after } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { badRequest, forbidden, guardOffice, serverError } from "@/lib/office/guard";
import { logOfficeAction } from "@/lib/office/audit";
import { parseAmount, toNumber } from "@/lib/office/money";
import { notifyUsers } from "@/lib/office/notifications";
import { syncProfitShare } from "@/lib/office/profit-share";
import { cleanText, parseDateOnly, todayPakistan, toJson } from "@/lib/office/serializers";
import {
  addManualCourierExpense,
  courierDeptUsers,
  ManualExpenseError,
} from "@/lib/office/manual-courier-expense";

export const preferredRegion = ["sin1"];

// §W67 (BR35) — super admin ka manual courier / Bykea kharcha (system se bahar
// wale case ka courier, ya kisi case ka dobara courier).
// GET            → { users } courier department ke users (form ka dropdown)
// GET ?q=<text>  → { cases } case chunne ke liye (case #, naam, Roll / Reg) —
//                  tamam offices + delivered bhi (dobara courier).
export async function GET(request: NextRequest) {
  const { session, denied } = await guardOffice("office:cases:read");
  if (denied) return denied;
  if (session.role !== "admin") return forbidden("Sirf super admin");
  try {
    const q = (new URL(request.url).searchParams.get("q") || "").trim();
    if (q) {
      const cases = await prisma.case.findMany({
        where: {
          OR: [
            { caseNumber: { contains: q, mode: "insensitive" } },
            { clientName: { contains: q, mode: "insensitive" } },
            { rollNumber: { contains: q, mode: "insensitive" } },
            { registrationNumber: { contains: q, mode: "insensitive" } },
          ],
        },
        orderBy: [{ lastActivityAt: "desc" }, { createdAt: "desc" }],
        take: 10,
        select: {
          id: true,
          caseNumber: true,
          clientName: true,
          rollNumber: true,
          registrationNumber: true,
          status: true,
          bookingOffice: { select: { name: true } },
        },
      });
      return NextResponse.json(
        toJson({
          cases: cases.map((row) => ({
            id: row.id,
            caseNumber: row.caseNumber,
            clientName: row.clientName || null,
            rollNumber: row.rollNumber,
            registrationNumber: row.registrationNumber,
            status: row.status,
            officeName: row.bookingOffice?.name ?? null,
          })),
        })
      );
    }
    return NextResponse.json({ users: await courierDeptUsers() });
  } catch (error) {
    return serverError(error);
  }
}

// POST { adminId, courierAmount?, bykeaAmount?, reason, expenseDate?, caseId? }
// Courier → user ka Courier kharcha; Bykea → user ka Other expenses. Case na
// ho → sirf admin profit se minus (kisi office par nahi); case ho → us case ka
// kharcha (booking office ka pehle wala formula).
export async function POST(request: NextRequest) {
  const { session, denied } = await guardOffice("office:cases:read");
  if (denied) return denied;
  if (session.role !== "admin") return forbidden("Manual courier kharcha sirf super admin daal sakta hai");
  try {
    const body = await request.json().catch(() => ({}));
    const amountOf = (value: unknown) => {
      if (value === undefined || value === null || value === "") return new Prisma.Decimal(0);
      return parseAmount(value);
    };
    const courierAmount = amountOf(body.courierAmount);
    const bykeaAmount = amountOf(body.bykeaAmount);
    if (courierAmount === null || bykeaAmount === null) return badRequest("Raqam sahi nahi hai");
    const reason = cleanText(body.reason, 250) || "";
    const expenseDate = parseDateOnly(body.expenseDate) ?? todayPakistan();
    const caseId = typeof body.caseId === "string" && body.caseId ? body.caseId : null;
    const adminId = typeof body.adminId === "string" ? body.adminId : "";

    const result = await addManualCourierExpense(session, {
      adminId,
      courierAmount,
      bykeaAmount,
      reason,
      expenseDate,
      caseId,
    });

    after(async () => {
      await logOfficeAction(session, {
        action: "dept.expense.manual",
        entity: result.caseId ? "Case" : "CompanyExpense",
        entityId: result.caseId ?? result.rows[0]?.id ?? "",
        after: {
          courierUser: result.user.name,
          courierUserId: result.user.adminId,
          courierAmount,
          bykeaAmount,
          reason,
          expenseDate,
          caseNumber: result.caseNumber,
          rows: result.rows.map((row) => ({ id: row.id, kind: row.kind, amount: row.amount, target: row.target })),
        },
      });
      // Partner office ka pool (case wala kharcha) — pehle wala formula.
      if (result.caseId) await syncProfitShare(result.caseId, session.adminId);
      const parts = result.rows.map(
        (row) => `${row.kind === "BYKEA" ? "Bykea" : "Courier"} Rs ${toNumber(row.amount).toLocaleString("en-PK")}`
      );
      await notifyUsers([result.user.adminId], {
        exclude: session.adminId,
        type: "dept.expense",
        title: `Admin ne aap ke hisaab mein kharcha daala: ${parts.join(" + ")}${result.caseNumber ? ` (case ${result.caseNumber})` : ""}`,
        body: reason,
        link: "/office/finance",
      });
    });

    return NextResponse.json(
      toJson({
        ok: true,
        caseNumber: result.caseNumber,
        rows: result.rows.map((row) => ({ id: row.id, kind: row.kind, amount: row.amount, target: row.target })),
      }),
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ManualExpenseError) return badRequest(error.message);
    return serverError(error);
  }
}
