import type { BookingOfficeType } from "@/lib/office/permissions";

// Finance contracts (wave 16). The API responses are normalized here so the
// UI code only deals with ONE canonical shape — the normalizers below accept
// both the new contract payloads and the previous field names (name →
// memberName, totalEarning → earning, {users} → {rows}, raw array → {expenses}).

/* ------------------------------ Users (contract 1) ------------------------------ */

export type FinanceUserRow = {
  memberId: string;
  memberName: string;
  userName: string | null;
  officeId: string;
  officeName: string;
  officeType: BookingOfficeType;
  percent: number;
  earning: number;
  expenseShare: number;
  wasool: number;
  due: number;
};

export type FinanceUsersPayload = {
  rows: FinanceUserRow[];
  totals: { earning: number; expenseShare: number; wasool: number; due: number };
};

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeUserRow(raw: any): FinanceUserRow {
  const earning = num(raw?.earning ?? raw?.totalEarning);
  const expenseShare = num(raw?.expenseShare);
  const wasool = num(raw?.wasool);
  return {
    memberId: String(raw?.memberId ?? raw?.id ?? ""),
    memberName: String(raw?.memberName ?? raw?.name ?? "—"),
    userName: raw?.userName ? String(raw.userName) : null,
    officeId: String(raw?.officeId ?? raw?.bookingOffice?.id ?? ""),
    officeName: String(raw?.officeName ?? raw?.bookingOffice?.name ?? "—"),
    officeType: (raw?.officeType ?? raw?.bookingOffice?.type ?? "FIXED_COMMISSION") as BookingOfficeType,
    percent: num(raw?.percent ?? raw?.profitPercent),
    earning,
    expenseShare,
    wasool,
    due: num(raw?.due ?? earning - expenseShare - wasool),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeUsersPayload(data: any): FinanceUsersPayload {
  const list: unknown[] = Array.isArray(data) ? data : data?.rows ?? data?.users ?? [];
  const rows = list.map(normalizeUserRow).filter((row) => row.memberId);
  const totals = data?.totals
    ? {
        earning: num(data.totals.earning ?? data.totals.totalEarning),
        expenseShare: num(data.totals.expenseShare),
        wasool: num(data.totals.wasool),
        due: num(data.totals.due),
      }
    : rows.reduce(
        (acc, row) => ({
          earning: acc.earning + row.earning,
          expenseShare: acc.expenseShare + row.expenseShare,
          wasool: acc.wasool + row.wasool,
          due: acc.due + row.due,
        }),
        { earning: 0, expenseShare: 0, wasool: 0, due: 0 }
      );
  return { rows, totals };
}

/* --------------------------- Member detail (contract 2) --------------------------- */

export type MemberEarningEntry = {
  id: string;
  date: string;
  type: string;
  direction: "CREDIT" | "DEBIT";
  amount: number;
  caseId: string | null;
  caseNumber: string | null;
  remarks: string | null;
};

export type MemberExpenseEntry = {
  id: string;
  entryDate: string;
  description: string;
  amount: number;
};

export type MemberPayoutEntry = {
  id: string;
  date: string;
  method: string | null;
  amount: number;
  remarks: string | null;
};

export type MemberSummary = { earning: number; expenseShare: number; wasool: number; due: number };

export type MemberFinanceDetail = {
  member: {
    memberId: string;
    name: string;
    officeId: string;
    officeName: string;
    officeType: BookingOfficeType;
    percent: number;
  };
  earnings: MemberEarningEntry[];
  expenses: MemberExpenseEntry[];
  payouts: MemberPayoutEntry[];
  summary: MemberSummary;
  // §W40 — PROFIT_SHARE office ka formula hisaab (all-time); baqi offices null.
  officeProfit: MemberOfficeProfit | null;
};

export type MemberOfficeProfit = {
  received: number;
  officeExpenses: number;
  caseExpenses: number;
  deptCommissions: number;
  otherExpenses: number;
  officeProfit: number;
  percent: number;
  share: number;
  // Account mein asal (earning − office expense share) — share ke barabar hona chahiye.
  account: number;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeMemberDetail(data: any): MemberFinanceDetail {
  const member = data?.member ?? {};
  const earning = num(data?.summary?.earning ?? data?.totals?.totalEarning);
  const expenseShare = num(data?.summary?.expenseShare);
  const wasool = num(data?.summary?.wasool ?? data?.totals?.wasool);
  return {
    member: {
      memberId: String(member?.memberId ?? member?.id ?? ""),
      name: String(member?.name ?? member?.memberName ?? "—"),
      officeId: String(member?.officeId ?? ""),
      officeName: String(member?.officeName ?? "—"),
      officeType: (member?.officeType ?? "FIXED_COMMISSION") as BookingOfficeType,
      percent: num(member?.percent ?? member?.profitPercent),
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    earnings: (Array.isArray(data?.earnings) ? data.earnings : []).map((e: any) => ({
      id: String(e?.id ?? ""),
      date: String(e?.date ?? e?.entryDate ?? ""),
      type: String(e?.type ?? ""),
      direction: (e?.direction === "DEBIT" ? "DEBIT" : "CREDIT") as "CREDIT" | "DEBIT",
      amount: num(e?.amount),
      caseId: e?.caseId ? String(e.caseId) : null,
      caseNumber: e?.caseNumber ? String(e.caseNumber) : null,
      remarks: e?.remarks ? String(e.remarks) : null,
    })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expenses: (Array.isArray(data?.expenses) ? data.expenses : []).map((e: any) => ({
      id: String(e?.id ?? ""),
      entryDate: String(e?.entryDate ?? e?.date ?? e?.expenseDate ?? ""),
      description: String(e?.description ?? e?.remarks ?? "Office expense"),
      amount: num(e?.amount),
    })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    payouts: (Array.isArray(data?.payouts) ? data.payouts : []).map((p: any) => ({
      id: String(p?.id ?? ""),
      date: String(p?.date ?? p?.entryDate ?? ""),
      method: p?.method ? String(p.method) : null,
      amount: num(p?.amount),
      remarks: p?.remarks ? String(p.remarks) : null,
    })),
    summary: {
      earning,
      expenseShare,
      wasool,
      due: num(data?.summary?.due ?? data?.totals?.due ?? earning - expenseShare - wasool),
    },
    officeProfit:
      data?.officeProfit && typeof data.officeProfit === "object"
        ? {
            received: num(data.officeProfit.received),
            officeExpenses: num(data.officeProfit.officeExpenses),
            caseExpenses: num(data.officeProfit.caseExpenses),
            deptCommissions: num(data.officeProfit.deptCommissions),
            otherExpenses: num(data.officeProfit.otherExpenses),
            officeProfit: num(data.officeProfit.officeProfit),
            percent: num(data.officeProfit.percent),
            share: num(data.officeProfit.share),
            account: num(data.officeProfit.account),
          }
        : null,
  };
}

/* ------------------------- Office expenses (contract 3) ------------------------- */

export type OfficeExpenseAllocation = { memberId: string; memberName: string; amount: number };

export type OfficeExpenseItem = {
  id: string;
  officeId: string;
  officeName: string;
  officeType: BookingOfficeType | null;
  entryDate: string;
  description: string;
  amount: number;
  allocations: OfficeExpenseAllocation[];
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeOfficeExpenses(data: any): OfficeExpenseItem[] {
  const list: unknown[] = Array.isArray(data) ? data : data?.expenses ?? [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return list.map((raw: any) => ({
    id: String(raw?.id ?? ""),
    officeId: String(raw?.officeId ?? raw?.bookingOfficeId ?? raw?.bookingOffice?.id ?? ""),
    officeName: String(raw?.officeName ?? raw?.bookingOffice?.name ?? "—"),
    officeType: (raw?.officeType ?? raw?.bookingOffice?.type ?? null) as BookingOfficeType | null,
    entryDate: String(raw?.entryDate ?? raw?.expenseDate ?? ""),
    description: String(raw?.description ?? ""),
    amount: num(raw?.amount),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    allocations: (Array.isArray(raw?.allocations) ? raw.allocations : []).map((a: any) => ({
      memberId: String(a?.memberId ?? ""),
      memberName: String(a?.memberName ?? a?.name ?? "—"),
      amount: num(a?.amount),
    })),
  }));
}

/* ------------------------- Payments / payouts (unchanged) ------------------------- */

export type PaymentRow = {
  id: string;
  amount: number;
  paymentDate: string;
  method: string;
  reference: string | null;
  remarks: string | null;
  submittedByName: string | null;
  case: {
    id: string;
    caseNumber: string;
    clientName: string;
    bookingOffice: { id: string; name: string } | null;
  };
};

export type PaymentsResponse = { items: PaymentRow[]; total: number; page: number; pageSize: number };

export type PayoutRequestRow = {
  id: string;
  amount: number;
  method: string | null;
  entryDate: string;
  remarks: string | null;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: string;
  createdByName?: string | null;
  // §W67: member ke bajaye admin ne accept kiya (force accept).
  forced?: boolean;
  member: { id: string; name: string; adminId: string | null } | null;
  bookingOffice: { id: string; name: string } | null;
};

/* --------------------------- Finance report (existing) --------------------------- */

// §W21 — Admin profit breakdown (GET /api/office/finance ...profit). Top-level
// profit is period-scoped; with ?officeId= it is scoped to that office. Har
// offices[] row bhi apna `profit` object + `remaining` (Σ baqi) rakhta hai.
// §W40 — PROFIT_SHARE office: owner ka formula + admin / members ka hissa.
// `ledger` = member ke account mein asal (PROFIT_SHARE/ADJUSTMENT − EXPENSE
// debits) — formula wale `share` se farq ho to modal warning dikhata hai.
export type ProfitSplit = {
  officeProfit: number;
  officeExpenses: number;
  caseExpenses: number;
  deptCommissions: number;
  otherExpenses: number;
  adminPercent: number;
  adminShare: number;
  members: Array<{ memberId: string; name: string; percent: number; share: number; ledger: number }>;
};

export type ProfitBreakdown = {
  received: number;
  caseExpenses: number;
  officeExpenses: number;
  companyExpenses: number;
  commissions: number;
  profitShares: number;
  extraShares: number;
  salaries: number;
  bonuses: number;
  deptCommissions: number;
  adjustments: number;
  /** §W21.4: expense ka member-borne hissa (sirf display/transparency). */
  caseExpensesMemberShare: number;
  officeExpensesMemberShare: number;
  deductionsTotal: number;
  net: number;
  split?: ProfitSplit | null;
};

export const EMPTY_PROFIT: ProfitBreakdown = {
  received: 0,
  caseExpenses: 0,
  officeExpenses: 0,
  companyExpenses: 0,
  commissions: 0,
  profitShares: 0,
  extraShares: 0,
  salaries: 0,
  bonuses: 0,
  deptCommissions: 0,
  adjustments: 0,
  caseExpensesMemberShare: 0,
  officeExpensesMemberShare: 0,
  deductionsTotal: 0,
  net: 0,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeProfit(raw: any): ProfitBreakdown | null {
  if (!raw || typeof raw !== "object") return null;
  return {
    received: num(raw.received),
    caseExpenses: num(raw.caseExpenses),
    officeExpenses: num(raw.officeExpenses),
    companyExpenses: num(raw.companyExpenses),
    commissions: num(raw.commissions),
    profitShares: num(raw.profitShares),
    extraShares: num(raw.extraShares),
    salaries: num(raw.salaries),
    bonuses: num(raw.bonuses),
    deptCommissions: num(raw.deptCommissions),
    adjustments: num(raw.adjustments),
    caseExpensesMemberShare: num(raw.caseExpensesMemberShare),
    officeExpensesMemberShare: num(raw.officeExpensesMemberShare),
    deductionsTotal: num(raw.deductionsTotal),
    net: num(raw.net),
    split:
      raw.split && typeof raw.split === "object"
        ? {
            officeProfit: num(raw.split.officeProfit),
            officeExpenses: num(raw.split.officeExpenses),
            caseExpenses: num(raw.split.caseExpenses),
            deptCommissions: num(raw.split.deptCommissions),
            otherExpenses: num(raw.split.otherExpenses),
            adminPercent: num(raw.split.adminPercent),
            adminShare: num(raw.split.adminShare),
            members: Array.isArray(raw.split.members)
              ? raw.split.members.map((member: { memberId?: unknown; name?: unknown; percent?: unknown; share?: unknown; ledger?: unknown }) => ({
                  memberId: String(member?.memberId ?? ""),
                  name: String(member?.name ?? "Member"),
                  percent: num(member?.percent),
                  share: num(member?.share),
                  ledger: num(member?.ledger),
                }))
              : [],
          }
        : null,
  };
}

// Profit deduction lines — modal mein isi order mein dikhte hain.
// §W21.4: "adjustments" line HATA di — ADJUSTMENT entries sirf profit-share
// re-calc deltas hain, ab profitShares NET mein fold ho jate hain (pehle
// gross 722,635 + adjustment −118,230 alag alag lines confusing thin).
// memberShare: line ke neeche grey subtext (expense lines only).
export const PROFIT_DEDUCTION_LINES: Array<{
  key: keyof ProfitBreakdown;
  label: string;
  memberShareKey?: "caseExpensesMemberShare" | "officeExpensesMemberShare";
}> = [
  { key: "caseExpenses", label: "Case expenses", memberShareKey: "caseExpensesMemberShare" },
  { key: "officeExpenses", label: "Office expenses (admin ka hissa)", memberShareKey: "officeExpensesMemberShare" },
  { key: "companyExpenses", label: "Company expenses" },
  { key: "commissions", label: "Commissions" },
  { key: "profitShares", label: "Profit shares (net)" },
  { key: "extraShares", label: "Extra shares" },
  { key: "salaries", label: "Salaries" },
  { key: "bonuses", label: "Bonuses" },
  { key: "deptCommissions", label: "Dept commissions" },
];

/* --------------------- Profit period selector (§W21) --------------------- */

export type ProfitPeriod = "ALL" | "THIS_MONTH" | "LAST_MONTH" | "CUSTOM";

export const PROFIT_PERIOD_LABELS: Record<ProfitPeriod, string> = {
  ALL: "All time",
  THIS_MONTH: "Current month",
  LAST_MONTH: "Last month",
  CUSTOM: "Custom",
};

export const ALL_TIME_FROM = "2020-01-01";

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function fmtYMD(d: Date) {
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

// Period → from/to (YYYY-MM-DD). PKT-shifted "today" (todayInputDate jaisa)
// taake month boundaries Pakistan time ke mutabiq hon.
export function profitPeriodRange(
  period: ProfitPeriod,
  custom?: { from: string; to: string }
): { from: string; to: string } {
  const now = new Date(Date.now() + 5 * 3_600_000);
  const today = fmtYMD(now);
  if (period === "THIS_MONTH") {
    return { from: `${now.getUTCFullYear()}-${pad2(now.getUTCMonth() + 1)}-01`, to: today };
  }
  if (period === "LAST_MONTH") {
    const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const last = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0));
    return { from: fmtYMD(first), to: fmtYMD(last) };
  }
  if (period === "CUSTOM" && custom?.from && custom?.to) {
    return { from: custom.from, to: custom.to };
  }
  return { from: ALL_TIME_FROM, to: today };
}

/* -------------------- Dept commissions (§W21, contract 2) -------------------- */

export type DeptCommissionRule = {
  categoryId: string;
  categoryName: string;
  setId: string | null;
  setName: string | null;
  printAmount: number;
  attestationAmount: number;
};

// §W51: kharchon ka hisaab (total / paid = accept ho chuki wapsi / pending
// request / remaining = admin se wasooli baqi).
export type DeptMoney = { total: number; paid: number; pending: number; remaining: number };

export type DeptCommissionSummaryUser = {
  adminId: string;
  name: string;
  role: string;
  earned: number;
  paid: number;
  remaining: number;
  // §W51: commission ki payment request jo user ne abhi accept nahi ki.
  pending: number;
  courier: DeptMoney;
  other: DeptMoney;
};

export type DeptPayoutKind = "COMMISSION" | "COURIER_EXPENSE" | "OTHER_EXPENSE";

export type DeptPayoutRequestRow = {
  id: string;
  adminId?: string;
  userName?: string | null;
  kind: DeptPayoutKind;
  amount: number;
  method: string | null;
  entryDate: string;
  remarks: string | null;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: string;
  createdByName: string | null;
  // §W67: user ke bajaye admin ne accept ki (force accept).
  forced?: boolean;
};

export type DeptExpenseRow = {
  id: string;
  amount: number;
  description: string;
  expenseDate: string;
  createdAt: string;
  canDelete: boolean;
  caseId?: string;
  caseNumber?: string;
  clientName?: string | null;
  // §W55: hatane ke liye qism — COURIER / BYKEA (case expense), OTHER; null = yahan se nahi.
  deleteKind?: string | null;
};

// §W52: user ka bheja hua kharcha jo admin ke review mein hai ya wapas hua.
export type DeptExpenseReviewRow = {
  id: string;
  kind: "COURIER" | "BYKEA" | "OTHER";
  caseId: string | null;
  caseNumber: string | null;
  amount: number;
  description: string;
  expenseDate: string;
  status: "PENDING" | "REJECTED";
  decisionNote: string | null;
  createdAt: string;
  canCancel: boolean;
};

export type DeptExpensesPayload = {
  totals: { courier: DeptMoney; other: DeptMoney; commissionPending: number };
  courier: DeptExpenseRow[];
  other: DeptExpenseRow[];
  requests: DeptPayoutRequestRow[];
  reviews: DeptExpenseReviewRow[];
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function deptMoney(raw: any): DeptMoney {
  const total = num(raw?.total);
  const paid = num(raw?.paid);
  return { total, paid, pending: num(raw?.pending), remaining: num(raw?.remaining ?? total - paid) };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function deptPayoutRow(raw: any): DeptPayoutRequestRow {
  const kind = raw?.kind === "COURIER_EXPENSE" || raw?.kind === "OTHER_EXPENSE" ? raw.kind : "COMMISSION";
  const status = raw?.status === "ACCEPTED" || raw?.status === "REJECTED" ? raw.status : "PENDING";
  return {
    id: String(raw?.id ?? ""),
    adminId: raw?.adminId ? String(raw.adminId) : undefined,
    userName: raw?.userName ? String(raw.userName) : null,
    kind,
    amount: num(raw?.amount),
    method: raw?.method ? String(raw.method) : null,
    entryDate: String(raw?.entryDate ?? ""),
    remarks: raw?.remarks ? String(raw.remarks) : null,
    status,
    createdAt: String(raw?.createdAt ?? ""),
    createdByName: raw?.createdByName ? String(raw.createdByName) : null,
    forced: Boolean(raw?.forced),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeDeptPayouts(data: any): DeptPayoutRequestRow[] {
  return (Array.isArray(data) ? data : []).map(deptPayoutRow).filter((row) => row.id);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeDeptExpenses(data: any): DeptExpensesPayload {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const row = (raw: any): DeptExpenseRow => ({
    id: String(raw?.id ?? ""),
    amount: num(raw?.amount),
    description: String(raw?.description ?? ""),
    expenseDate: String(raw?.expenseDate ?? ""),
    createdAt: String(raw?.createdAt ?? ""),
    canDelete: Boolean(raw?.canDelete),
    caseId: raw?.caseId ? String(raw.caseId) : undefined,
    caseNumber: raw?.caseNumber ? String(raw.caseNumber) : undefined,
    clientName: raw?.clientName ? String(raw.clientName) : null,
    deleteKind: raw?.deleteKind ? String(raw.deleteKind) : null,
  });
  return {
    totals: {
      courier: deptMoney(data?.totals?.courier),
      other: deptMoney(data?.totals?.other),
      commissionPending: num(data?.totals?.commissionPending),
    },
    courier: (Array.isArray(data?.courier) ? data.courier : []).map(row),
    other: (Array.isArray(data?.other) ? data.other : []).map(row),
    requests: (Array.isArray(data?.requests) ? data.requests : []).map(deptPayoutRow),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    reviews: (Array.isArray(data?.reviews) ? data.reviews : []).map((raw: any) => ({
      id: String(raw?.id ?? ""),
      kind: raw?.kind === "COURIER" || raw?.kind === "BYKEA" ? raw.kind : "OTHER",
      caseId: raw?.caseId ? String(raw.caseId) : null,
      caseNumber: raw?.caseNumber ? String(raw.caseNumber) : null,
      amount: num(raw?.amount),
      description: String(raw?.description ?? ""),
      expenseDate: String(raw?.expenseDate ?? ""),
      status: raw?.status === "REJECTED" ? "REJECTED" : "PENDING",
      decisionNote: raw?.decisionNote ? String(raw.decisionNote) : null,
      createdAt: String(raw?.createdAt ?? ""),
      canCancel: Boolean(raw?.canCancel),
    })),
  };
}

export type DeptCommissionEntry = {
  id: string;
  entryDate: string;
  // §W30: COURIER bhi.
  kind: "PRINTING" | "ATTESTATION" | "COURIER";
  amount: number;
  caseId: string;
  caseNumber: string;
  caseCategory: string;
};

export type DeptCommissionPayout = {
  id: string;
  entryDate: string;
  amount: number;
  method: string | null;
  remarks: string | null;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeDeptSummary(data: any): DeptCommissionSummaryUser[] {
  const list: unknown[] = Array.isArray(data) ? data : (data?.users ?? []);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return list.map((raw: any) => ({
    adminId: String(raw?.adminId ?? raw?.id ?? ""),
    name: String(raw?.name ?? "—"),
    role: String(raw?.role ?? ""),
    earned: num(raw?.earned),
    paid: num(raw?.paid),
    remaining: num(raw?.remaining ?? num(raw?.earned) - num(raw?.paid)),
    pending: num(raw?.pending),
    courier: deptMoney(raw?.courier),
    other: deptMoney(raw?.other),
  })).filter((row) => row.adminId);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeDeptEntries(data: any): { entries: DeptCommissionEntry[]; payouts: DeptCommissionPayout[] } {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const entries = (Array.isArray(data?.entries) ? data.entries : []).map((raw: any) => ({
    id: String(raw?.id ?? ""),
    entryDate: String(raw?.entryDate ?? raw?.date ?? ""),
    kind: (raw?.kind === "ATTESTATION" || raw?.kind === "COURIER" ? raw.kind : "PRINTING") as DeptCommissionEntry["kind"],
    amount: num(raw?.amount),
    caseId: String(raw?.caseId ?? ""),
    caseNumber: String(raw?.caseNumber ?? "—"),
    caseCategory: String(raw?.caseCategory ?? ""),
  }));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const payouts = (Array.isArray(data?.payouts) ? data.payouts : []).map((raw: any) => ({
    id: String(raw?.id ?? ""),
    entryDate: String(raw?.entryDate ?? raw?.date ?? ""),
    amount: num(raw?.amount),
    method: raw?.method ? String(raw.method) : null,
    remarks: raw?.remarks ? String(raw.remarks) : null,
  }));
  return { entries, payouts };
}

export type FinanceReportOffice = {
  id: string;
  name: string;
  type: BookingOfficeType;
  income: number;
  commissions: number;
  salaries: number;
  officeExpenses: number;
  /** §W21: Σ baqi amounts of this office's cases. */
  remaining?: number;
  /** §W21: is office ka profit breakdown (same shape as top-level profit). */
  profit?: ProfitBreakdown | null;
};

export type FinanceReport = {
  from: string;
  to: string;
  summary: {
    income: number;
    commissions: number;
    caseExpenses: number;
    salaries: number;
    otherExpenses: number;
    officeExpenses: number;
    officeExpensesTotal: number;
    profit: number;
    liabilities: number;
    paymentsCount: number;
  };
  offices: FinanceReportOffice[];
  /** §W21: admin profit breakdown (period / office scoped). */
  profit?: ProfitBreakdown | null;
};

/* --------------------------------- Ledger --------------------------------- */

export type LedgerEntry = {
  id: string;
  type: string;
  direction: "CREDIT" | "DEBIT";
  amount: number;
  entryDate: string;
  method: string | null;
  remarks: string | null;
  bookingOffice: { id: string; name: string };
  member: { id: string; name: string } | null;
  case: { id: string; caseNumber: string; clientName: string } | null;
};

export type LedgerResponse = {
  items: LedgerEntry[];
  total: number;
  page: number;
  pageSize: number;
  officeBalances: Record<string, number>;
  memberBalances: Record<string, number>;
  memberBalance?: number | null;
};

/* ------------------------------ Labels / grouping ------------------------------ */

export const OFFICE_TYPE_SHORT: Record<BookingOfficeType, string> = {
  FIXED_COMMISSION: "Fixed Commission",
  PROFIT_SHARE: "Profit Share",
  SALARY: "Salary",
};

export const EARNING_TYPE_LABELS: Record<string, string> = {
  COMMISSION_HALF: "Commission 50%",
  COMMISSION_FINAL: "Commission full",
  COMMISSION_ADJUST: "Commission adjust",
  PROFIT_SHARE: "Profit share",
  EXTRA_SHARE: "Extra share",
  BONUS: "Bonus",
  ADJUSTMENT: "Adjustment",
  DISCOUNT: "Discount (commission se)",
};

export type OfficeGroup = {
  officeId: string;
  officeName: string;
  officeType: BookingOfficeType;
  rows: FinanceUserRow[];
};

export function groupUsersByOffice(rows: FinanceUserRow[]): OfficeGroup[] {
  const map = new Map<string, OfficeGroup>();
  for (const row of rows) {
    let group = map.get(row.officeId);
    if (!group) {
      group = { officeId: row.officeId, officeName: row.officeName, officeType: row.officeType, rows: [] };
      map.set(row.officeId, group);
    }
    group.rows.push(row);
  }
  return Array.from(map.values()).sort((a, b) => a.officeName.localeCompare(b.officeName));
}
