import { NextRequest, NextResponse, after } from "next/server";
import { caseSearchWhere } from "@/lib/office/case-search";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/auth";
import { badRequest, guardOffice, serverError } from "@/lib/office/guard";
import { logOfficeAction } from "@/lib/office/audit";
import { caseScope, canSeeOffice, isDeptWorker } from "@/lib/office/case-access";
import { nextCaseNumber } from "@/lib/office/case-numbers";
import { parseAmount, toNumber } from "@/lib/office/money";
import { CASE_DEPT_EXPENSE_KINDS } from "@/lib/office/dept-expenses";
import { cleanText, toJson } from "@/lib/office/serializers";
import { planCaseDates } from "@/lib/office/date-recheck";
import { safeVerifyCaseDates } from "@/lib/office/date-verify";
import { CASE_STATUSES, CLOSED_CASE_STATUSES, LEGACY_CASE_STATUSES } from "@/lib/office/permissions";
import { notifyAdmins } from "@/lib/office/notifications";
import { caseListInclude, serializeCaseRow, stripCaseMoney } from "@/lib/office/case-detail";
import { caseQueueCounts, DEPT_QUEUE_PERMISSIONS } from "@/lib/office/case-queues";
import { tracksCaseReads, unreadCaseCount, unreadCaseIds } from "@/lib/office/case-read";
import { uploadOfficeFile } from "@/lib/office/r2";
import { caseActivityView } from "@/lib/office/case-activity";
import {
  findCachedOffice,
  getOfficeAttestationTypes,
  getOfficeCategories,
  getOfficeCategorySets,
} from "@/lib/office/setup-cache";
import {
  deptQueueWhere,
  clientPictureVersion,
  isFilingLimited,
  parseCaseInput,
  serializeFilingCase,
  slimServices,
  unseenWarningCaseIds,
} from "@/lib/office/workflow";

export const preferredRegion = ["sin1"];

// §W60: after() mein AI date research (90s tak) — function ko waqt chahiye.
export const maxDuration = 300;

const PAGE_SIZE = 50;

// §W18: department-queue permission map → lib/office/case-queues.ts
// (DEPT_QUEUE_PERMISSIONS; §W35 queue counts bhi wahi use karte hain).

type DeptQueueRow = Prisma.CaseGetPayload<{ include: typeof caseListRowInclude }>;

// §W18 privacy: department-queue mein DOOSRE offices ki rows ka slim shape —
// filing-limited payload (serializeFilingCase) + department ke kaam ke
// fields. Money fields (agreedAmount / totals / payments / expenses /
// commission) aur contacts kabhi nahi. `limited: true` flag UI ke liye.
async function serializeDeptQueueCase(item: DeptQueueRow) {
  const base = (await serializeFilingCase(item)) as Record<string, unknown>;
  return toJson({
    ...base,
    bookingOffice: { id: item.bookingOffice.id, name: item.bookingOffice.name },
    attestations: item.attestations.map((a) => ({
      id: a.id,
      status: a.status,
      scheduledDate: a.scheduledDate,
      completedDate: a.completedDate,
      attestationType: { name: a.attestationType.name },
    })),
    expectedPrintingDate: item.expectedPrintingDate,
    isPrinted: item.isPrinted,
    courierNumber: item.courierNumber,
    createdAt: item.createdAt,
    currentAttestationId: item.currentAttestationId,
    // W21: verification number + filing done-state on slim rows too.
    onlineVerificationNumber: item.onlineVerificationNumber ?? null,
    customLabel: item.customLabel ?? null,
    customLabelColor: item.customLabelColor ?? null,
    filingFilesCount: item._count.files,
    filingDone: item._count.files > 0 && item.status !== "WAITING_FOR_FILE",
    limited: true,
  });
}

// F6: list rows ke liye sirf zaroori fields — attestations ka slim select
// (list page ke badges sirf id/status/completedDate/type-name use karte hain),
// payments ke sirf totals wale scalar fields. §W14.2: expenses ka slim select
// (amount/description) expenseSummary ke liye; ledger kabhi include nahi hota.
// Payload mein raw payments nahi bhejte (totals kaafi hai).
const caseListRowInclude = {
  bookingOffice: { select: { id: true, name: true, type: true } },
  category: { select: { id: true, name: true } },
  set: { select: { id: true, name: true } },
  attestations: {
    orderBy: { order: "asc" as const },
    select: {
      id: true,
      status: true,
      // §W18: scheduledDate dept-queue ke slim rows mein chahiye.
      scheduledDate: true,
      completedDate: true,
      attestationType: { select: { name: true } },
    },
  },
  payments: { select: { id: true, amount: true, status: true, paymentDate: true } },
  // §W14.2: expenseSummary ke liye slim expense rows (amount + description,
  // newest first). DB chhota hai is liye poori rows cheap hain.
  expenses: {
    orderBy: { expenseDate: "desc" as const },
    select: { amount: true, description: true },
  },
  // W21: filtered count — filing queue rows need filingFilesCount/filingDone
  // (pending vs done colors). Prisma filtered _count keeps this free.
  _count: { select: { files: { where: { department: "FILING" } } } },
  // §W56: extra services (list mein naam + amount; filing ko reissue ka nishan).
  services: {
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" as const },
    select: {
      id: true,
      name: true,
      amount: true,
      reissue: true,
      reissueDoneAt: true,
      remarks: true,
      imageKey: true,
      musadiqa: true,
      musadiqaStatus: true,
      customName: true,
      customDoneAt: true,
    },
  },
} satisfies Prisma.CaseInclude;

export async function GET(request: NextRequest) {
  const { session, denied } = await guardOffice("office:cases:read");
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "";
  const officeId = searchParams.get("officeId") || "";
  const q = (searchParams.get("q") || "").trim();
  const deptRaw = (searchParams.get("dept") || "").trim().toLowerCase();
  // Legacy alias: purana "atta" URL key ab "attestation" hai.
  const dept = deptRaw === "atta" ? "attestation" : deptRaw;
  const history = searchParams.get("history") === "1";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  // §W18: dept-queue mode mein jab viewer ke paas us department ki write
  // permission ho to office restriction nahi lagti (tamam offices ka queue).
  // Booking user baghair us department permission ke own-office scoped rehta
  // hai (purana behavior).
  const deptPermission = dept ? DEPT_QUEUE_PERMISSIONS[dept] : undefined;
  const crossOfficeQueue = Boolean(deptPermission && hasPermission(session, deptPermission));
  const where: Prisma.CaseWhereInput = crossOfficeQueue ? {} : { ...caseScope(session) };
  // §W11.1: filter accepts all 13 new keys (+ legacy keys as fallback).
  const ALL_STATUSES: readonly string[] = [...CASE_STATUSES, ...LEGACY_CASE_STATUSES];
  if (status && ALL_STATUSES.includes(status)) where.status = status;
  // "open" = abhi main flow mein hai (DELIVERED + musadiqa post-delivery
  // stages aur CANCELLED ke ilawa).
  if (status === "open") {
    where.status = { notIn: [...CLOSED_CASE_STATUSES] };
  }
  if (officeId && canSeeOffice(session, officeId)) where.bookingOfficeId = officeId;
  // §N7 department queues: ?dept=filing|printing|attestation|courier.
  if (dept) {
    const deptWhere = deptQueueWhere(dept, history);
    if (deptWhere) where.AND = [...(Array.isArray(where.AND) ? where.AND : []), deptWhere];
  }
  // §W68: search case ki har (dekhne ke qabil) tafseel mein — address, category / technology, set, notes,
  // services, attestations, numbers, office; har lafz alag se (lib/office/case-search.ts).
  const searchWhere = caseSearchWhere(q, session);
  if (searchWhere) where.AND = [...(Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : []), searchWhere];

  // §W35: har queue ke upar us ke cases ki tadad (status + dept queues) aur
  // super admin ka unread count — isi request mein (alag API call nahi).
  const filingLimited = isFilingLimited(session);
  // §W36: printing / attestation / courier worker — rows mein koi raqam nahi.
  const deptWorker = isDeptWorker(session);
  // §W46: courier queue — har row par delivery address(es) (courier slip ka
  // kaam). Dept worker ko sirf courier permission ke saath (detail payload
  // jaisa); admin / cashier / booking (apna office) ko hamesha.
  const courierAddresses = dept === "courier" && (!deptWorker || hasPermission(session, "office:courier:write"));
  // §W51: courier queue — courier permission wale ka har case par APNA daala
  // hua courier kharcha (list se hi amount add hota hai; dobara na daale).
  const courierOwnExpense = dept === "courier" && hasPermission(session, "office:courier:write");
  const tracksReads = tracksCaseReads(session);
  const [items, total, counts, unread] = await Promise.all([
    prisma.case.findMany({
      where,
      // §W64 (owner): aakhri activity wala case sab se upar (Urgent ka badge
      // waise hi; pehle Urgent hamesha upar + naye bane pehle).
      orderBy: [{ lastActivityAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: caseListRowInclude,
    }),
    prisma.case.count({ where }),
    filingLimited ? Promise.resolve(null) : caseQueueCounts(session, officeId),
    tracksReads ? unreadCaseCount(session.adminId) : Promise.resolve(null),
  ]);

  // W21: filing queue (non-history) — pending (WAITING_FOR_FILE) pehle, phir
  // done rows; stable sort se group ke andar aakhri-activity order wahi rehta
  // hai. (Page-level sort: filing queue chhoti hoti hai.)
  if (dept === "filing" && !history) {
    items.sort((a, b) => {
      const aPending = a.status === "WAITING_FOR_FILE" ? 0 : 1;
      const bPending = b.status === "WAITING_FOR_FILE" ? 0 : 1;
      return aPending - bPending;
    });
  }

  // §N7: filing department gets the stripped payload (no money fields).
  // Cache-Control: no-store — list har waqt fresh honi chahiye (live refresh).
  const NO_STORE = { "Cache-Control": "no-store" };
  if (filingLimited) {
    const rows = await Promise.all(items.map((item) => serializeFilingCase(item)));
    return NextResponse.json({ items: rows, total, page, pageSize: PAGE_SIZE }, { headers: NO_STORE });
  }

  const [unseen, unreadIds, addressRows, courierExpenseRows, courierPendingRows] = await Promise.all([
    unseenWarningCaseIds(
      session,
      items.map((item) => item.id)
    ),
    tracksReads ? unreadCaseIds(session.adminId, items) : Promise.resolve(null),
    courierAddresses && items.length > 0
      ? prisma.caseAddress.findMany({
          where: { caseId: { in: items.map((item) => item.id) } },
          orderBy: { createdAt: "asc" },
          select: { id: true, caseId: true, address: true, label: true },
        })
      : Promise.resolve(null),
    courierOwnExpense && items.length > 0
      ? prisma.caseExpense.groupBy({
          by: ["caseId", "kind"],
          where: {
            caseId: { in: items.map((item) => item.id) },
            kind: { in: [...CASE_DEPT_EXPENSE_KINDS] },
            createdById: session.adminId,
          },
          _sum: { amount: true },
        })
      : Promise.resolve(null),
    // §W52 / §W55: user ke wo courier / Bykea kharche jo abhi admin ke review mein hain.
    courierOwnExpense && items.length > 0
      ? prisma.deptExpenseRequest.groupBy({
          by: ["caseId", "kind"],
          where: {
            caseId: { in: items.map((item) => item.id) },
            kind: { in: [...CASE_DEPT_EXPENSE_KINDS] },
            status: "PENDING",
            adminId: session.adminId,
          },
          _sum: { amount: true },
        })
      : Promise.resolve(null),
  ]);
  const addressesOf = (caseId: string) =>
    (addressRows || [])
      .filter((row) => row.caseId === caseId)
      .map((row) => ({ id: row.id, address: row.address, label: row.label }));
  const sumOf = (
    rows: Array<{ caseId: string | null; kind: string | null; _sum: { amount: Prisma.Decimal | null } }> | null,
    caseId: string,
    kind: string
  ) => toNumber(rows?.find((row) => row.caseId === caseId && row.kind === kind)?._sum.amount ?? 0);
  // §W55: row par manzoor (Expense) + review mein (Pending) — courier aur Bykea alag.
  const myExpenseFields = (caseId: string) => ({
    myCourierExpense: sumOf(courierExpenseRows, caseId, "COURIER"),
    myCourierPending: sumOf(courierPendingRows, caseId, "COURIER"),
    myBykeaExpense: sumOf(courierExpenseRows, caseId, "BYKEA"),
    myBykeaPending: sumOf(courierPendingRows, caseId, "BYKEA"),
  });

  const rows = await Promise.all(
    items.map(async (item) => {
      // §W18 privacy: doosre offices ki rows (jo sirf dept-queue permission
      // ki wajah se visible hain) slim shape mein — koi money field nahi.
      if (!canSeeOffice(session, item.bookingOfficeId)) {
        const slim = (await serializeDeptQueueCase(item)) as Record<string, unknown>;
        if (unreadIds) slim.unread = unreadIds.has(item.id);
        if (addressRows) slim.addresses = addressesOf(item.id);
        if (courierExpenseRows) Object.assign(slim, myExpenseFields(item.id));
        return slim;
      }
      const row = serializeCaseRow(item, { hasUnseenWarning: unseen.has(item.id) }) as Record<string, unknown>;
      // §W64: "Last activity" (kya + kab); department worker ko paise wala kaam sirf "Update".
      row.lastActivity = caseActivityView(item, deptWorker);
      delete row.lastActivityAction;
      delete row.lastActivityDetail;
      // F6: raw payment/expense rows list payload mein nahi — totals aur
      // expenseSummary pehle se computed hain.
      delete row.payments;
      delete row.expenses;
      // W21: filing queue pending/done flags (slim rows bhi — upar
      // serializeDeptQueueCase mein). onlineVerificationNumber serializeCaseRow
      // ke ...item spread se khud aa jata hai.
      row.filingFilesCount = item._count.files;
      // §W56: reissue par WAITING_FOR_FILE — purani files ke bawajood pending.
      row.filingDone = item._count.files > 0 && item.status !== "WAITING_FOR_FILE";
      row.limited = false;
      // §W58: client picture (filing queue mein dekhein / download).
      row.hasClientPicture = Boolean(item.clientPictureKey);
      row.clientPictureVersion = clientPictureVersion(item.clientPictureKey);
      row.clientPictureType = item.clientPictureType;
      // §W56: extra services — list mein naam + amount (+ musadiqa / custom halat).
      row.services = item.services.map((service) => ({
        id: service.id,
        name: service.name,
        amount: toNumber(service.amount),
        reissue: service.reissue,
        reissueDone: Boolean(service.reissueDoneAt),
        musadiqa: service.musadiqa,
        musadiqaStatus: service.musadiqaStatus,
        customName: service.customName,
        customDone: Boolean(service.customDoneAt),
        remarks: service.reissue ? service.remarks : null,
        hasImage: Boolean(service.imageKey),
      }));
      if (unreadIds) row.unread = unreadIds.has(item.id);
      if (addressRows) row.addresses = addressesOf(item.id);
      if (courierExpenseRows) Object.assign(row, myExpenseFields(item.id));
      if (deptWorker) {
        const safe = stripCaseMoney(row);
        delete safe.payments;
        delete safe.expenses;
        delete safe.ledger;
        // §W56: department worker ko services sirf kaam ke liye (raqam nahi).
        safe.services = slimServices(item.services);
        safe.bookingOffice = { id: item.bookingOffice.id, name: item.bookingOffice.name, type: null };
        return safe;
      }
      return row;
    })
  );

  return NextResponse.json(
    {
      items: rows,
      total,
      page,
      pageSize: PAGE_SIZE,
      counts,
      unread,
    },
    { headers: NO_STORE }
  );
}

export async function POST(request: NextRequest) {
  const { session, denied } = await guardOffice("office:cases:write");
  if (denied) return denied;

  try {
    const { fields: body, clientPicture } = await parseCaseInput(request);

    // Booking office users always create for their own office.
    const bookingOfficeId =
      session.role === "booking_office"
        ? session.bookingOfficeId || ""
        : typeof body.bookingOfficeId === "string"
          ? body.bookingOfficeId
          : "";
    if (!bookingOfficeId) return badRequest("Booking office select karein");
    // §W20: office / category / set / attestation-type static data hain —
    // cached loaders (60s + tag invalidation) ek hi parallel batch mein
    // (pehle ye 4 alag sequential DB round-trips thi). Checks ka order aur
    // error messages bilkul wahi hain.
    const [office, categories, categorySets, attestationTypes] = await Promise.all([
      findCachedOffice(bookingOfficeId),
      getOfficeCategories(),
      getOfficeCategorySets(),
      getOfficeAttestationTypes(),
    ]);
    if (!office || !office.isActive) return badRequest("Booking office nahi mila ya inactive hai");

    // §N7: client name is optional; at least one of Roll Number / Registration
    // Number is compulsory.
    const clientName = cleanText(body.clientName, 200) || "";
    const rollNumber = cleanText(body.rollNumber, 80);
    const registrationNumber = cleanText(body.registrationNumber, 80);
    if (!rollNumber && !registrationNumber) return badRequest("Roll Number ya Registration Number lazmi hai");

    // Category ab LAZMI hai (F4) — select karna zaroori, aur active honi chahiye.
    const categoryId = typeof body.categoryId === "string" ? body.categoryId.trim() : "";
    if (!categoryId) return badRequest("Category select karna lazmi hai");
    const category = categories.find((row) => row.id === categoryId) ?? null;
    if (!category || !category.isActive) return badRequest("Category nahi mili ya inactive hai");

    // §W14.9: optional set — diya ho to usi category ka hona chahiye taake
    // dates engine + workflow creation se hi set par chalein.
    const setId = typeof body.setId === "string" && body.setId.trim() ? body.setId.trim() : "";
    if (setId) {
      const set = categorySets.find((row) => row.id === setId) ?? null;
      if (!set || !set.isActive) return badRequest("Set of Attestations nahi mila ya inactive hai");
      if (set.categoryId !== categoryId) return badRequest("Set of Attestations is category ka nahi hai");
    }

    const agreedAmount =
      body.agreedAmount === undefined || body.agreedAmount === "" ? null : parseAmount(body.agreedAmount);
    if (body.agreedAmount !== undefined && body.agreedAmount !== "" && agreedAmount === null) {
      return badRequest("Agreed amount sahi nahi hai");
    }

    const attestationTypeIds: string[] = Array.isArray(body.attestationTypeIds)
      ? [...new Set((body.attestationTypeIds as unknown[]).filter((id): id is string => typeof id === "string"))]
      : [];
    if (attestationTypeIds.length > 0) {
      const knownTypeIds = new Set(attestationTypes.map((row) => row.id));
      if (!attestationTypeIds.every((typeId) => knownTypeIds.has(typeId))) {
        return badRequest("Koi attestation type nahi mila");
      }
    }

    const contacts = (Array.isArray(body.contacts) ? body.contacts : [])
      .map((c: { phone?: unknown; label?: unknown }) => ({
        phone: cleanText(c?.phone, 40),
        label: cleanText(c?.label, 60),
      }))
      .filter((c: { phone: string | null }) => c.phone) as Array<{ phone: string; label: string | null }>;
    const addresses = (Array.isArray(body.addresses) ? body.addresses : [])
      .map((a: { address?: unknown; label?: unknown }) => ({
        address: cleanText(a?.address, 500),
        label: cleanText(a?.label, 60),
      }))
      .filter((a: { address: string | null }) => a.address) as Array<{ address: string; label: string | null }>;

    // BR3.1: type-1 commission snapshot from the office's grid.
    // §W51: office ka expense rule (kitna % expenses commission se minus)
    // bhi isi waqt case par — rule baad mein badle to sirf naye cases par.
    let commissionAmount = new Prisma.Decimal(0);
    let expenseDeductPercent = new Prisma.Decimal(0);
    if (office.type === "FIXED_COMMISSION" && categoryId) {
      const [grid, rule] = await Promise.all([
        prisma.bookingOfficeCommission.findUnique({
          where: { bookingOfficeId_categoryId: { bookingOfficeId, categoryId } },
        }),
        prisma.bookingOffice.findUnique({ where: { id: bookingOfficeId }, select: { expenseDeductPercent: true } }),
      ]);
      if (grid) commissionAmount = grid.amount;
      if (rule) expenseDeductPercent = rule.expenseDeductPercent;
    }

    // §W45 (BR3.1a): commission office ka case us office ka member khud
    // banaye to grid ka poora commission usi ke naam (pehle jaisa). Admin /
    // cashier banaye to admin se faisla: poora / nahi / partial — aur
    // commission kis member ke account mein jaye. Faisla na ho to 409
    // (koi write nahi; page sawal dikha kar dobara bhejta hai).
    let commissionMode: string | null = null;
    let commissionMemberId: string | null = null;
    if (office.type === "FIXED_COMMISSION" && session.role !== "booking_office") {
      const members = await prisma.bookingOfficeMember.findMany({
        where: { bookingOfficeId },
        select: { id: true, name: true, adminId: true, isActive: true },
        orderBy: { createdAt: "asc" },
      });
      if (!members.some((member) => member.adminId === session.adminId)) {
        const activeMembers = members.filter((member) => member.isActive);
        const raw = (body.commissionDecision ?? null) as { mode?: unknown; amount?: unknown; memberId?: unknown } | null;
        const pickedMemberId = typeof raw?.memberId === "string" ? raw.memberId : "";
        if (pickedMemberId && !activeMembers.some((member) => member.id === pickedMemberId)) {
          return badRequest("Commission wala member nahi mila ya inactive hai");
        }
        commissionMemberId = pickedMemberId || (activeMembers.length === 1 ? activeMembers[0].id : null);

        if (commissionAmount.greaterThan(0)) {
          const mode = typeof raw?.mode === "string" ? raw.mode : "";
          if (!["FULL", "NONE", "PARTIAL"].includes(mode)) {
            return NextResponse.json(
              {
                error: `Is case ka commission Rs ${toNumber(commissionAmount).toLocaleString("en-PK")} banta hai — booking office ko dena hai ya nahi?`,
                needsCommissionDecision: {
                  amount: toNumber(commissionAmount),
                  officeName: office.name,
                  categoryName: category.name,
                  members: activeMembers.map((member) => ({ id: member.id, name: member.name })),
                },
              },
              { status: 409 }
            );
          }
          if (mode === "PARTIAL") {
            const partial = parseAmount(raw?.amount);
            if (!partial || !partial.greaterThan(0) || !partial.lessThan(commissionAmount)) {
              return badRequest(
                `Partial commission 0 se zyada aur poore commission (Rs ${toNumber(commissionAmount).toLocaleString("en-PK")}) se kam ho`
              );
            }
            commissionAmount = partial;
          } else if (mode === "NONE") {
            commissionAmount = new Prisma.Decimal(0);
          }
          if (mode !== "NONE" && !commissionMemberId && activeMembers.length > 1) {
            return badRequest("Commission kis member ke account mein jaye — member select karein");
          }
          commissionMode = mode;
        }
      }
    }

    const year = new Date(Date.now() + 5 * 3_600_000).getUTCFullYear();

    // Client picture (optional) goes to R2 like payment slips.
    let clientPictureKey: string | null = null;
    let clientPictureType: string | null = null;

    const created = await prisma.$transaction(async (tx) => {
      const caseNumber = await nextCaseNumber(tx, year);
      if (clientPicture) {
        const uploaded = await uploadOfficeFile(clientPicture, `clients/${caseNumber}`);
        clientPictureKey = uploaded.key;
        clientPictureType = uploaded.type;
      }
      return tx.case.create({
        data: {
          caseNumber,
          bookingOfficeId,
          createdByAdminId: session.adminId,
          categoryId,
          // §W14.9: optional set connect (dates engine creation se chale).
          setId: setId || null,
          // §W11.1: naya case hamesha 1st payment pending se start hota hai.
          status: "FIRST_PAYMENT_PENDING",
          clientName,
          rollNumber,
          registrationNumber,
          agreedAmount: agreedAmount ?? new Prisma.Decimal(0),
          agreedAmountRemarks: cleanText(body.agreedAmountRemarks, 500),
          courierNumber: cleanText(body.courierNumber, 120),
          // W21: optional online verification number (sticker flow, F2/F3).
          onlineVerificationNumber: cleanText(body.onlineVerificationNumber, 60),
          isUrgent: Boolean(body.isUrgent),
          clientPictureKey,
          clientPictureType,
          commissionAmount,
          commissionMode,
          commissionMemberId,
          expenseDeductPercent,
          notes: cleanText(body.notes, 2000),
          contacts: { create: contacts },
          addresses: { create: addresses },
          attestations: {
            create: attestationTypeIds.map((attestationTypeId, index) => ({
              attestationTypeId,
              order: index + 1,
            })),
          },
        },
        include: caseListInclude,
      });
    }, { maxWait: 10000, timeout: 30000 });

    // §W32/§W60: set ke baghair chuni gayi attestations ki dates FORAN (AI ke
    // intezar ke baghair): kal se, har ek apne mulk / din ke qaide aur tarteeb
    // (Board → ibcc → Mofa → Saudi Embassy → Mofa Saudi) se. Online AI check baad mein.
    if (!setId && created.attestations.length > 0) {
      await planCaseDates(created.id, {}, session);
      after(async () => {
        // §W61: har date ka online check (Tavily khabrein + AI).
        await safeVerifyCaseDates(created.id, session);
      });
    }

    await logOfficeAction(session, {
      action: "case.create",
      entity: "Case",
      entityId: created.id,
      after: {
        caseNumber: created.caseNumber,
        clientName,
        bookingOfficeId,
        categoryId,
        agreedAmount,
        ...(commissionMode ? { commissionMode, commissionAmount, commissionMemberId } : {}),
      },
    });

    // §W11.8: case.create → tamam admins ko notification.
    await notifyAdmins({
      exclude: session.adminId,
      type: "case.create",
      title: `New case ${created.caseNumber}`,
      link: `/office/cases/${created.id}`,
    });

    return NextResponse.json(serializeCaseRow(created), { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
