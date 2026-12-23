# 05 — Agent Log (append-only)

Format for every entry (copy the template, newest entry at the **bottom**):

```
## [YYYY-MM-DD HH:mm] Agent: <name/model> — Task(s): P0.1, P0.2
Done:
- ...
Half-done / caveats:
- ...
Files touched:
- ...
Next step for the next agent:
- exact task id + first concrete action
Open questions (if any):
- ...
```

Rules: never delete earlier entries; never rewrite history; if you undo someone's
work, say so in your own entry.

---

## [2026-09-30 —] Agent: Claude (Fable 5.1) — Task: planning
Done:
- Analysed the existing codebase (auth, permissions, admin UI, Supabase storage, bot AI helper, migrations style).
- Wrote `00_README.md`–`04_ROADMAP.md` and this log. Added root `CLAUDE.md` pointer.
Half-done / caveats:
- No local `.env`/DB in this environment; migrations cannot be executed here, only validated.
Files touched:
- docs/office-module/*, CLAUDE.md
Next step for the next agent:
- Start Phase 0 at P0.1 (this same agent continues below).

## [2026-09-30 —] Agent: Claude (Fable 5.1) — Tasks: P0.1–P0.12, P1.1–P1.4, P2.1, P3.4
Done:
- Phase 0 complete: deps (`@aws-sdk/client-s3`, `s3-request-presigner`), `.env.example` R2 vars, full Prisma schema + migration `20261001120000_office_module`, `prisma validate/generate` OK, `auth.ts` office permissions + `bookingOfficeId` in session/JWT, `lib/office/{permissions,r2,audit,money,serializers,case-numbers,guard,client,labels,case-access,working-day}.ts`, users API supports roles + booking office + member sync, `SubAdminPanel` role/office/preset UI, `AdminNav` "Office" item, login/admin redirects for office roles.
- Phase 1: setup APIs (booking-offices CRUD, members, commissions grid, categories, attestation-types), `OfficeNav`, `OfficePageFrame`, `/office/setup` page (`SetupPanels.tsx`, `WorkingDayPanel.tsx`), `/office` dashboard + `/api/office/dashboard`.
- BR7 working-day engine (`working-day.ts`) + `/api/office/working-day` GET/POST/PUT/DELETE.
- `npm run typecheck` green at this point.
Half-done / caveats:
- P1.5 seed script not written (optional).
- Rule nuance added while coding (documented in 03_BUSINESS_RULES.md BR3.4/BR3.6): when `agreedAmount` is 0 (not yet set) only the half commission is credited; extra-share adjustments use `EXTRA_SHARE` CREDIT/DEBIT rows (not COMMISSION_ADJUST) so the two targets stay separable.
Files touched:
- see git status; all new files under src/lib/office, src/app/office, src/app/api/office, src/components/office.
Next step for the next agent:
- P3.3 `src/lib/office/commission.ts` (`recomputeCaseFinancials`) then P2.2 cases APIs, P3.1/P3.2 payments APIs (this agent continues below).

## [2026-09-30 —] Agent: Claude (Fable 5.1) — Tasks: P2.2–P2.5, P3.1–P3.3, P3.5–P3.6, P4.1–P4.2, P5.1–P5.4, P6.1–P6.2, P7.1–P7.4, P1.5
Done:
- Backend: `lib/office/commission.ts` (`recomputeCaseFinancials`, BR1/BR3 incl. half/final/adjust + extra-share rows), `profit-share.ts` (BR4), `ledger.ts` (balances/liabilities), `case-detail.ts` (detail serializer + `profitStale`), `case-access.ts`.
- APIs: cases (list/create/detail/PATCH/DELETE, contacts, addresses, attestations, status, remaining, commission, expenses, profit), payments (create w/ R2 slip, list, verify PATCH, DELETE, slip signed-URL), ledger (list/balances/payout/delete), salaries, company expenses, finance report (BR6), dashboard, working-day.
- UI: `/office` dashboard, `/office/cases` (filters, attestation chips, printing date), `/office/cases/new`, `/office/cases/[id]` split into `components/office/case/*` (header+alerts+ExtraAmountPopup, info, money/commission/remaining, payments, attestations+print+status, contacts/addresses, expenses+ledger+audit), `/office/payments` cashier queue, `/office/ledger` (accounts, payouts, salaries, company expenses tabs), `/office/finance`, `/office/setup` (offices/members/commission grid, categories, attestation types, working-day overrides).
- `scripts/seed-office-defaults.ts`, `scripts/test-office.ts` (+ `npm run test:office`, `db:seed:office`), README "Office module" section.
- Verification: `npm run typecheck` ✅, `npm run lint` ✅. `next build` compiles all routes ✅ but the static-prerender step fails in THIS environment because `src/app/layout.tsx` calls `getSiteSettings()` (needs a real DATABASE_URL) — pre-existing behaviour, same as before this module; on Vercel/with `.env` it builds.
Half-done / caveats:
- Nothing has been executed against a real database: the migration SQL is hand-written and validated only via `prisma validate`. FIRST thing with a real DB: `npx prisma migrate deploy` (or paste the SQL in Supabase), then `npm run db:seed:office`, then `npm run dev` + `npm run test:office`.
- R2 env vars must be set before slip upload works (clear error otherwise).
- Not committed (owner did not ask). Working tree has all changes; `public/pdf.worker.min.mjs` postinstall change was reverted.
Files touched:
- `git status` shows the full list (src/lib/office, src/app/office, src/app/api/office, src/components/office, scripts, docs, README, package.json, schema + migration, auth/users/AdminNav/SubAdminPanel/login edits).
Next step for the next agent:
- Run against a real DB (see caveats) and fix anything the smoke test surfaces. Then consider: pagination on ledger page, per-role dashboards polish, PDF/print view of a case, WhatsApp share of expected printing date.
Open questions (for the owner):
- Type-1 offices: when agreedAmount is still 0, only the half commission is credited until the fee is set (documented BR3.4). Confirm this is desired.
- Should booking-office logins see their office's ledger balance (currently yes, read-only)?

## [2026-10-08 —] Agent: Claude (Fable 5.1) — Wave 2026-10: N1, N2, N3 (docs 06)
Done:
- N3: `FloatingHomeButton` + `BotChatWidget` ("Sawal poochein" trigger aur chat bubble)
  ab `/office/*` par bhi render nahi hote (`/admin` guard pehle se tha). Public site par
  dono waise hi kaam karte hain. `SubmitQuestionModal` sirf confirmation modal hai
  (floating trigger nahi), isliye touch nahi kiya.
- N1: `AdminNav` se single generic "Office" entry hata di; office destinations
  (Dashboard /office, Cases, Payments, Ledger, Finance, Setup) ab DIRECT top-level nav
  items hain — same look, `adminCanAny` permission-filtered (OfficeNav jaisa), super
  admin ko sab. Icons + `hidden md:inline` labels, overflow-x-auto intact.
- N2 API: `POST /api/office/setup/booking-offices` ab `users: [{name,email,password,role}]`
  accept karta hai — poora office + default member + saare users + audit rows ek
  `prisma.$transaction` mein. Validation: email unique (DB + list ke andar duplicate),
  password min 6, role ∈ OFFICE_ROLES (tamam 7 roles). Naya route
  `POST /api/office/setup/booking-offices/[id]/users` mojooda office mein baad mein user
  add karne ke liye. Shared logic naye `src/lib/office/office-users.ts` mein
  (`validateOfficeUser` + `createOfficeUser`: bcrypt hash, ROLE_PRESETS permissions,
  bookingOfficeId, booking_office role par BookingOfficeMember auto-link — /api/admin/users
  ka mirror). GET booking-offices ab `users` (id/name/email/role/isActive) bhi include karta hai.
- N2 UI: `SetupPanels.tsx` Booking Offices panel redesign — create card mein "Users / Roles"
  sub-section (inline rows: naam, email, password show/hide eye toggle, role dropdown
  ROLE_LABELS ke sath, remove row; khaali rows submit par filter). Selected office ke neeche
  naya `OfficeUsersEditor` (mojooda logins list + inline add row). Members (profit %) aur
  commission grid waise ke waise. `/office/setup` page par heading add ki.
- Verification: `npm run typecheck` ✅ green (tsc --noEmit, 0 errors) — lekin NOTE:
  shared repo ka node_modules is environment mein bar bar wipe/install ho raha tha
  (doosre wave-2 installer + FUSE portal FS jahan symlinks/chmod kaam nahi karte), isliye
  typecheck ek fresh copy `/tmp/tc` mein chalaya gaya (source usi waqt repo se sync,
  `npm install` wahan clean, `prisma generate` OK). Repo mein node_modules/.bin ke
  wrapper scripts (tsc, prisma — plain sh jo node invoke karte hain) maine chhore hain
  kyunke is FS par npm .bin symlinks bana nahi sakta.
Half-done / caveats:
- Typecheck repo ke andar `npm run typecheck` se verify nahi ho saka (node_modules churn);
  /tmp/tc copy par green hai. Agla agent jab repo node_modules stable ho to ek dafa
  `npm run typecheck` repo mein dohra le.
- Kuch bhi commit nahi kiya (owner ne nahi kaha); saari changes working tree mein hain.
Files touched:
- src/components/FloatingHomeButton.tsx, src/components/BotChatWidget.tsx,
  src/components/admin/AdminNav.tsx, src/components/office/SetupPanels.tsx,
  src/app/office/setup/page.tsx, src/app/api/office/setup/booking-offices/route.ts,
  src/app/api/office/setup/booking-offices/[id]/users/route.ts (NEW),
  src/lib/office/office-users.ts (NEW), docs/office-module/05_AGENT_LOG.md (append).
Next step for the next agent:
- Repo node_modules stable hone par repo mein `npm run typecheck` re-run karein; phir
  real DB ke sath N2 flow (office + users create, baad mein user add) smoke test karein.


## [2026-10-08 —] Agent: Claude (subagent, date-engine mission) — Wave 2026-10: N5 + N6 engine & APIs (docs 06)
Done:
- `src/lib/office/date-engine.ts` (NEW): deterministic working-day engine over the
  HolidayClosure table (scopes PAKISTAN/ISLAMABAD/QUETTA/GUJRAT/LAHORE/EMBASSIES_ISB/SAUDI),
  weekends PK Sat+Sun / Saudi Fri+Sat. Exports `isPakistanWorkingDay(date, city?)`,
  `isSaudiWorkingDay`, `firstWorkingDayOnOrAfter`, `firstWorkingDayAfterOffset`,
  `specialMofaCityDate` (Islamabad → Gujrat → Lahore priority, city stored),
  `saudiEmbassyDate` (+2, ISB working day on Tue/Wed/Thu/Fri, no EMBASSIES_ISB closure),
  `mofaSaudDate` (+4, Saudi working day Sun–Wed), `formatDdMmYy`, and the
  orchestrator `generateSetDates(caseId)`.
- `generateSetDates`: computes every set step per §N5 (Roll Number mode for
  UV_IDCC/BACK_NEVTCC 2nd-step sets + Matric Tech (i)/(iii): suffix 19/20/21 → year
  2020/2021/2022 via payment month/day in that year, else random pick from
  WorkingDatePool year=2019 excluding Sat/Sun; UV/Back-Navttc paired ≥3 days later,
  pair noted on both steps. QR/CURRENT_NEVTCC family + Board-only (v)/(vii): Board =
  payment+5 (PAK+QUETTA rule), QR = Board+2 (ISB). Special Mofa: i-style payment+7,
  ii-style prev+1, Medical MOH_ATTA+1, CPLS/APAC Navttc+1. Medical/CPLS/APAC
  formulas per §N5). Upserts AttestationType by label + CaseAttestation
  (caseId+typeId); sets Board Attestation Number once per case (never re-consumes the
  counter). Missing first RECEIVED payment / empty 2019 pool → steps stay pending,
  `pending` status + Roman-Urdu reasons returned, never throws.
- Deviation (documented in code): regeneration keeps an existing step's status
  (IN_PROGRESS/DONE) and keeps the old date when the new computation is pending —
  brief said "status PENDING" but wiping attestation-department progress on regenerate
  would break N7. Confirm with owner.
- `src/lib/office/hijri.ts` (NEW): tabular (civil) Hijri conversion, comment notes
  ±1 day approximation. `src/lib/office/board-attestation.ts` (NEW): atomic
  BoardAttestationCounter increment (upsert+increment in tx), format
  `[year last digit][MM][count pad-3, grows past 999]`, leading `0`→`8`.
  `src/lib/office/rnumber.ts` (NEW): `parseRollSuffix`, `boardYearForSuffix`
  (19→2020, 20→2021, 21→2022, else null = 2019 pool), dim rule for categories
  "DAE 3Y BBTE"/"DBA 3Y BBTE" suffix 22..29 → set names containing "(i)"
  dimmed, reason "Ye set is Roll Number ke liye available nahi".
- APIs (all guardOffice + logOfficeAction, `NextResponse.json({error})` on failure):
  `GET /api/office/setup/sets` (?categoryId, ?rollNumber → per-set dimmed info,
  office:cases:read); `POST|DELETE /api/office/cases/[id]/set` (office:cases:write +
  findAccessibleCase, rejects dimmed with 403 Roman-Urdu, auto-generates dates if a
  RECEIVED payment exists); `POST /api/office/cases/[id]/generate-dates`
  (office:attestation:write, admin bypasses); `GET|POST|PATCH|DELETE
  /api/office/setup/holidays` (office:setup:write, filters year/scope);
  `GET|POST|DELETE /api/office/setup/date-pool` (office:setup:write, POST validates
  the date is a PK working day, 30-per-year cap, `?suggest=1` returns next
  candidate working dates not yet pooled).
- Payment verify hook (`payments/[id]/route.ts` PATCH): when a payment newly turns
  RECEIVED and it is the case's first RECEIVED payment → status NEW/PAYMENT_PENDING
  becomes WAITING_FOR_FILE, and if Case.setId is set `generateSetDates` runs
  (awaited, errors logged not thrown). Extra-amount/commission logic untouched.
Half-done / caveats:
- Repo node_modules on the fuse FS repeatedly broke (concurrent installs); per lead
  coordination, verification was done in a full copy at /tmp/w2:
  `npx prisma validate` ✅, `npx prisma generate` ✅, `npm run typecheck` ✅ (zero
  errors, against the latest repo state incl. other agents' files). If repo
  node_modules is repaired later, re-run `npm run typecheck` there once.
- Nothing executed against a real DB (same as previous entries).
- UI for set selection / holidays / date-pool panels not in scope (comes later).
Files touched:
- src/lib/office/{date-engine,hijri,board-attestation,rnumber}.ts (NEW),
  src/app/api/office/setup/sets/route.ts (NEW),
  src/app/api/office/cases/[id]/set/route.ts (NEW),
  src/app/api/office/cases/[id]/generate-dates/route.ts (NEW),
  src/app/api/office/setup/holidays/route.ts (NEW),
  src/app/api/office/setup/date-pool/route.ts (NEW),
  src/app/api/office/payments/[id]/route.ts (hook added),
  docs/office-module/05_AGENT_LOG.md (this entry).
Next step for the next agent:
- N7/N10 UI: case set-selection dropdown consuming GET /api/office/setup/sets
  (?categoryId&rollNumber, honour `dimmed`), holidays + date-pool admin panels,
  attestation-department step UI over CaseAttestation scheduledDate/notes.
Open questions (for the owner):
- Suffix 19/20/21: brief fixes only the Board/UV YEAR (2020/2021/2022); engine uses
  the first payment's month/day inside that year → first working day. Confirm.
- Regenerate keeps DONE/IN_PROGRESS step status (see Deviation above). Confirm.


---

## Entry — N6 admin UI: Holidays panel + 2019 Working Dates Pool panel (setup page)

Task: N6 follow-up — admin panels for `HolidayClosure` and `WorkingDatePool` on
`/office/setup` (permission `office:setup:write`, same visibility pattern as the
other setup panels via `OfficePageFrame`).

Done:
- NEW `src/components/office/HolidayPanel.tsx` — HolidayClosure CRUD. Lists all
  holidays grouped by year (desc), date asc inside each year; columns: date
  (dd-mmm-yyyy via shared `formatDate`), coloured scope badge
  (PAKISTAN / ISLAMABAD / QUETTA / GUJRAT / LAHORE / EMBASSIES_ISB / SAUDI),
  reason, Edit + Delete per row. Add/edit form (date picker, scope dropdown,
  reason text) — POST for add, PATCH for edit (upsert note shown: same
  date+scope updates reason). Roman-Urdu messages ("Chhuti add ho gayi",
  "Chhuti update ho gayi", "Delete ho gaya") + the required note about
  non-working dates and approximate Eid dates. Scope list is mirrored locally
  (date-engine.ts is server-only — must not be imported into a client bundle).
- NEW `src/components/office/DatePoolPanel.tsx` — WorkingDatePool panel. Year
  selector (2019–2030, default 2019), X/30 count badge, list of pooled dates
  with delete, manual date add (POST), "Suggest dates" button
  (GET ?year=Y&suggest=1) rendering candidate chips with one-click add
  (POST per date) plus a "Sab add karein" loop button that stops on the first
  API error and shows it as-is. Required note about random Board-date picks
  when Roll Number last digits are not 19–29.
- `src/components/office/SetupPanels.tsx` — only re-exports the two new
  default-export panels (`HolidayPanel`, `DatePoolPanel`) so page imports stay
  in one place; no existing panel touched.
- `src/app/office/setup/page.tsx` — renders both panels in a 2-col grid under
  `WorkingDayPanel`, sharing the existing `onMessage` toast.
Style: matches existing panels exactly (rounded-2xl border cards, slate
palette, primary-600 buttons, same input/btn class strings, mobile-friendly
grids + overflow-x-auto tables).

Verification (per ENV RULE — nothing installed in the repo): full copy at
/tmp/w4c (repo sans node_modules; node_modules seeded from the repo copy since
/tmp/tc did not exist), `npm install --no-audit --no-fund` (reconcile) ✅,
`npx prisma generate` ✅, `npm run typecheck` ✅ (zero errors, against latest
repo state incl. other agents' files). No DB access available (as before).
No commit made — working tree left as-is.

Files touched:
- src/components/office/HolidayPanel.tsx (NEW),
  src/components/office/DatePoolPanel.tsx (NEW),
  src/components/office/SetupPanels.tsx (re-export lines only),
  src/app/office/setup/page.tsx (render the 2 panels),
  docs/office-module/05_AGENT_LOG.md (this entry).

Next step for the next agent:
- N7/N10 UI remaining: case set-selection dropdown (GET /api/office/setup/sets),
  attestation-department step UI over CaseAttestation scheduledDate/notes.

## Entry — Wave 5: §N8/N9 finance rules + department links (backend, subagent)

- `src/app/api/office/office-expenses/route.ts` (NEW): `GET ?bookingOfficeId=&from=&to=`
  (office:ledger:read; booking_office login scoped to own office) lists OfficeExpense
  with office + member names. `POST {bookingOfficeId, memberId?, amount, description,
  expenseDate}` (office:expenses:write; admin bypasses) in ONE transaction creates the
  OfficeExpense row + ledger write per §N8: FIXED_COMMISSION → EXPENSE DEBIT on office
  ledger (memberId when given — "minus from that user's commission"; company profit
  impact zero, only payout liability shrinks); PROFIT_SHARE → same EXPENSE DEBIT plus
  pool deduction in finalize (below); SALARY → NO ledger debit, company cost in finance
  only. `DELETE ?id=` admin-only; ledger rows are never deleted (BR1.5) so the EXPENSE
  debit is neutralised with a reversing EXPENSE CREDIT on the same entryDate, all in
  one transaction + audit.
- `src/lib/office/profit-share.ts`: §N8 — pool = received − case expenses − office
  expenses (OfficeExpense of the office, floored at 0), then split by profitPercent.
  `ProfitShareSummary` gains `officeExpenses`. Re-finalize stays idempotent (only
  PROFIT_SHARE/ADJUSTMENT rows compared).
- `src/app/api/office/finance/route.ts`: presets `daily`/`weekly` added as aliases of
  today/week. Fetches OfficeExpense rows in range: per-office breakdown field
  `offices[].officeExpenses` (all types, informational); summary gains
  `officeExpenses` (SALARY-office rows = company cost, subtracted from profit) and
  `officeExpensesTotal` (all rows, NOT subtracted); day rows gain `officeExpenses`.
  No double count: commission-office expenses sit in EXPENSE ledger debits (not in
  SHARE_TYPES) and profit-share expenses are already netted in the share credits, so
  neither is subtracted again. Response shape only extended, nothing renamed.
- `src/app/api/office/ledger/route.ts` + `src/lib/office/ledger.ts`: new
  `memberBalance(memberId, officeId?)` helper; `GET ?memberId=` response gains
  `memberBalance` (all-time CREDIT−DEBIT, office-scoped when known). memberId filter
  + memberBalances already existed. EXPENSE entries from office-expenses POST appear
  in member/office ledgers automatically.
- `src/app/api/office/setup/department-links/route.ts` (NEW): `GET` any authenticated
  office user (active links; `?all=1` + office:setup:write shows inactive too),
  `POST`/`PATCH`/`DELETE` office:setup:write with logOfficeAction; URL must start
  http(s)://.
- `src/lib/office/labels.ts`: LEDGER_TYPE_LABELS gains `EXPENSE: "Office expense"`.
- booking-offices route NOT touched: GET already includes `users` (Wave-3 work).
Known accounting note (per spec, flagged): for PROFIT_SHARE offices the expense is
reflected twice at the office-AGGREGATE balance (reduced share credits + EXPENSE
debit); per-member balances are correct (memberBalances ignores null-member rows).
This matches the Wave-5 spec literally; revisit with owner if aggregate display
should net it out.
Verify: full-repo copy at /tmp/w5 (repo node_modules was broken — 29 entries, so
fresh `npm install --no-audit --no-fund` there), `npx prisma validate` OK,
`npx prisma generate` OK, `npm run typecheck` zero errors. Not committed.

## Entry — Wave 4: §N7 department workflow + case model changes (backend, subagent)
Done:
- `src/lib/office/workflow.ts` (NEW): department constants + permission map
  (FILING→office:filing:write etc.), remark-target role mapping + allowed
  targets (booking→ADMIN/ATTA/PRINTING, filing→ADMIN/BOOKING/PRINTING,
  printing/atta/courier/admin→any), `deptQueueWhere` (?dept=filing|printing|
  atta|courier, filing `history=1`), `setMissingWarning` (status PRINTED+ &
  setId null), `unseenWarningCaseIds`, `serializeFilingCase` (stripped payload:
  id/caseNumber/category name/Roll Number/Registration Number/notes/status/setName/client
  picture signed URL only), `evaluateCaseCompletion` (all set-step
  CaseAttestations DONE — fallback: ALL CaseAttestations DONE when no set — AND
  an ATTA file with stepKey=FINAL ⇒ status COMPLETED; forward-only),
  `activateWorkflowOnFirstPayment` (first RECEIVED payment ⇒ WAITING_FOR_FILE +
  generateSetDates when set selected; accepts IN_PROCESS because it runs after
  recomputeCaseFinancials — fixes Wave-2 hook that never fired), `parseCaseInput`
  (JSON or multipart w/ clientPicture file).
- `src/lib/office/r2.ts`: `uploadDepartmentFile` (pdf/image ≤10MB, video
  ≤100MB) for department files; payment-slip upload untouched.
- `src/lib/office/case-access.ts` (§N9): booking_office scoped to own office
  UNLESS `office:cases:read-all`; company-side roles see all.
- `src/lib/office/case-detail.ts`: list+detail include `set`; detail returns
  setName/setMissingWarning/hasUnseenWarning/clientPictureUrl; filing role gets
  `serializeFilingCase` (no money fields at all). `serializeCaseRow` gains
  setName/setMissingWarning/hasUnseenWarning.
- `cases/route.ts`: GET `?dept=` queues + urgent-first ordering + warnings;
  POST clientName OPTIONAL (""), Roll Number OR Registration Number required (400
  "Roll Number ya Registration Number lazmi hai"), agreedAmountRemarks/courierNumber/
  isUrgent/clientPicture (multipart→R2).
- `cases/[id]/route.ts` PATCH: same fields + clientPicture replace (old R2
  object deleted), combined roll/reg check against existing values.
- `cases/[id]/files/route.ts` (NEW): GET signed-URL list; POST multipart
  (file+department+stepKey?+title?) with per-department permission and status
  side-effects in one tx (first FILING→WAITING_FOR_PRINTING; first
  PRINTING→PRINTED+isPrinted+printedAt; ATTA→evaluateCaseCompletion;
  COURIER→DELIVERED); DELETE ?id= uploader's department or admin.
- `cases/[id]/attestations/route.ts` PATCH: office:atta:write can move steps
  forward-only PENDING→IN_PROGRESS→DONE (+completedDate), status/notes/date
  edits stay with office:attestation:write; COMPLETED now requires FINAL attestation
  file (evaluateCaseCompletion), ATTESTATION auto-move kept.
- `cases/[id]/remarks/route.ts` (NEW): POST {text,targets[]} role-limited;
  GET visibility = admin-all / targeted-at-my-department / created-by-me, with
  recipient ids+seenAt+hasUnseenWarning; PATCH {recipientId} marks seen.
- `cases/[id]/discount-requests/route.ts` (NEW): POST {amount,reason} (one
  PENDING per case, ≤ agreedAmount), GET list.
- `api/office/discount-requests/route.ts` (NEW): GET admin/cashier (optional
  ?status=); PATCH {id,action,deductFrom,partialCommissionAmount?} — ACCEPT in
  tx: mark ACCEPTED, decrement Case.agreedAmount (recompute keeps remaining
  consistent), DISCOUNT DEBIT LedgerEntry for the commission part (PROFIT part
  absorbed by company, audit-only), then recomputeCaseFinancials.
- `api/office/bonus-requests/route.ts` (NEW): GET (admin/cashier all, booking
  office own), POST {bookingOfficeId?,caseId?,amount,reason}, PATCH accept ⇒
  BONUS CREDIT LedgerEntry to office (deductFrom COMMISSION|PROFIT recorded).
- `payments/route.ts` POST + `payments/[id]/route.ts` PATCH: both call
  `activateWorkflowOnFirstPayment` (direct-RECEIVED creates were missing the
  hook; verify-hook bug fixed, see above).
- `permissions.ts`: booking_office + courier presets gain office:remarks:write
  (N7 requires them to send targeted remarks).
- schema.prisma: LedgerEntry type comment extended with DISCOUNT | BONUS
  (comment only, no migration needed — types are plain strings).
Status transition table (auto): first RECEIVED payment ⇒ WAITING_FOR_FILE ⇒
first FILING file ⇒ WAITING_FOR_PRINTING ⇒ first PRINTING file ⇒ PRINTED ⇒
attestation step IN_PROGRESS ⇒ ATTESTATION ⇒ all set steps DONE + FINAL ATTA file ⇒
COMPLETED ⇒ COURIER file ⇒ DELIVERED. CANCELLED stays admin-only.
Half-done / caveats:
- Courier queue "payment clear" simplified per brief: status COMPLETED +
  courierNumber + ≥1 address (no received-vs-agreed check).
- CaseRemarkRecipient.seenAt is per TARGET (schema), so one department user
  marking seen clears the warning for colleagues of the same department.
- Case clientName column stays required String — empty name stored as "".
- No pages/components (backend-only mission). N7 UI still open.
Verify: full-repo copy at /tmp/w4 (repo node_modules broken on fuse FS; fresh
`npm install --no-audit --no-fund` there per ENV RULE), `npx prisma generate`
OK, `npm run typecheck` zero errors (repo state incl. Wave-5 files at sync
time). NOT committed, per instructions.
Next step for the next agent:
- N7/N8 UI: department queues (?dept=), file upload/view per department,
  targeted remarks UI + warning badges (setMissingWarning/hasUnseenWarning/
  isUrgent), discount/bonus request + decision popups.

## Entry — Wave 5 UI: §N9 department links panel + login/nav surfaces (subagent)

Mission: UI for department access links (backend route
`api/office/setup/department-links` already existed from Wave 5 backend).
Files touched (owned scope only, NOT committed):
- `src/components/office/DepartmentLinksPanel.tsx` (NEW): CRUD admin panel
  (office:setup:write, loads `?all=1`). Department dropdown
  (BOOKING_OFFICE/CASHIER/FILING/PRINTING/ATTA/COURIER/OTHER), label, url,
  order, isActive toggle (inline PATCH), edit/delete rows. Includes the
  required note: "In links ka DNS Vercel men manually add karna ho ga — yahan
  siraf link record hota hai." Style copied from HolidayPanel.
- `src/app/office/setup/page.tsx`: renders <DepartmentLinksPanel> at the
  bottom, imported directly from the new file (SetupPanels.tsx untouched).
- `src/app/admin/login/page.tsx`: below the login card, tries
  GET /api/office/setup/department-links. NOTE: the GET route requires an
  office session (guardOffice office:cases:read → 401 logged-out), so for
  logged-out visitors the fetch fails and the static hint "Department links
  admin se hasil karein" is shown instead (per mission brief — API auth NOT
  weakened). If the fetch ever succeeds (e.g. session still alive), active
  links render as small chips (label → url, target _blank).
- `src/components/office/OfficeNav.tsx`: new "Links" dropdown in the center
  nav (any office user), fetches active links, label + ExternalLink icon,
  opens new tab; backdrop click closes menu. Existing nav items untouched.
Verify: fresh copy at /tmp/w4d (repo node_modules is stub-only; fresh
`npm install --no-audit --no-fund` in /tmp/w4d per ENV RULE — nothing
installed in the repo), `npx prisma generate` OK, `npm run typecheck`
zero errors. NOT committed, per instructions.
Next step: none for N9 UI. Open from previous entries: N7/N8 department
queues/remarks UI.

## Entry — Wave 6 UI: §N7/N8 department workflow UI — cases create/list/detail (subagent)

Mission: full department-workflow UI over the Wave-4 backend APIs (owned
scope only: `src/app/office/cases/**` + `src/components/office/case/**`,
plus two additive shared-lib edits; NOT committed).

Done:
- Case CREATE (`cases/new/page.tsx`): client name ab optional; Roll Number +
  Registration Number fields with note "Roll Number ya Registration Number — in men se aik lazmi
  hai" + client-side validation (submit disabled/error); remarks textarea;
  agreed amount remarks; client picture (image) file input; submit hamesha
  multipart FormData (parseCaseInput ke mutabiq, arrays JSON strings);
  success par detail page redirect.
- Cases LIST (`cases/page.tsx`): department queue tabs (?dept=filing|
  printing|atta|courier) — tab sirf matching office:<dept>:write permission
  par, admin/cashier ko sab; filing tab par "History" toggle (?history=1);
  "All cases" tab. Row badges: URGENT (red, isUrgent), red "Set missing"
  badge (title "Is case ka set select nahi kiya gaya"), amber dot
  (title "Aap ke department ke liye new remarks"). Admin/cashier ko per-row
  "Expense" quick action → `/office/cases/[id]#expenses`. Filing-stripped
  list payload (no bookingOffice/totals/attestations/isPrinted) ke liye
  saare cells optional-safe. Existing filters (q/status/officeId/paging)
  unchanged.
- NEW `case/CaseFileViewer.tsx`: in-app modal viewer for R2 signed URLs —
  image (zoom), pdf (pdfjs, getDocument({url}) + fetch/Uint8Array fallback),
  video (<video controls>). ImageViewer/PdfViewer jaise hi style (signed URL
  se, /api/media ke bajaye — shared components touch nahi kiye).
- NEW `case/CaseFilesCard.tsx`: per-department sections. FILING: upload
  1–2 pdf/image + list. PRINTING: filing files ki alag list (dekhne/download
  ke liye) + printed proof upload (image/pdf/video). ATTA: per-set-step
  optional upload (stepKey dropdown selected set ke steps se) + alag
  highlighted "Final file (lazmi)" uploader (stepKey=FINAL). COURIER:
  printing+attestation files "Dekhein" se in-app viewer mein + courier slip upload.
  Upload sirf us dept ki write permission par (admin sab); lists sab ke liye
  read-only; delete own-dept/admin. Upload ke baad detail reload (status
  workflow aage barhta hai).
- NEW `case/CaseSetCard.tsx`: GET setup/sets?categoryId&rollNumber se sets;
  dimmed sets opacity-50 + cursor-not-allowed + reason tooltip/text (select
  bhi disabled); select = POST cases/[id]/set; selected set ke steps with
  scheduledDate/status/notes (detail.attestations se label match) + Board
  step par Board Attestation # chip; "Dates generate karein" button
  (office:attestation:write / office:atta:write / cashier — API khud guard
  karta hai) → POST generate-dates, pendingReasons amber box mein.
- NEW `case/CaseRemarksCard.tsx`: visible remarks list (creator name+role,
  time, target chips with seen ✓); amber "Aap ke department ke liye new
  remarks" banner + "Mark seen" (tamam forMe unseen recipients PATCH);
  create form target checkboxes role-limited (booking→ADMIN/ATTA/PRINTING,
  filing→ADMIN/BOOKING/PRINTING, printing/atta/courier/admin→sab), sirf
  office:remarks:write par.
- NEW `case/CaseDiscountCard.tsx`: booking (office:cases:write) request form
  {amount, reason} → POST cases/[id]/discount-requests; admin/cashier
  (payments:verify) pending par Decide popup: radio COMMISSION/PROFIT/
  PARTIAL (+ partial commission amount input) → PATCH
  /api/office/discount-requests; Reject button; poori history status chips
  ke sath; accept par detail reload (agreed amount ghatti hai).
- NEW `case/CaseBonusCard.tsx`: booking office form {amount, reason} (caseId
  auto-linked) → POST /api/office/bonus-requests; admin/cashier is case ki
  requests (GET se caseId filter) Decide popup COMMISSION/PROFIT → PATCH;
  history chips.
- NEW `case/FilingCaseView.tsx`: filing role ke liye detail page ka limited
  render (API payload bhi stripped hai) — sirf category, r/reg, remarks
  (notes), client picture (viewer), status, set name, FILING files card,
  remarks card. Koi money/payment card nahi. cases/[id] page role===filing
  par ye render karta hai.
- CaseHeader: URGENT badge + "Urgent karein/hatayein" toggle
  (office:cases:write, PATCH isUrgent); red banner jab setMissingWarning;
  Board Attestation # chip; set name header line mein.
- CaseInfoCard: courierNumber row + edit; clientName optional (r/reg lazmi
  validation); client picture thumbnail (click → viewer) + edit mode mein
  picture replace (multipart PATCH); Set row.
- CaseMoneyCard: agreed amount ke sath remarks view/edit
  (PATCH agreedAmountRemarks, office:cases:write).
- CaseAttestations: atta role (office:atta:write, bina attestation:write)
  per-step "Shuru karein"/"Done karein" forward-only buttons; Board step par
  Board Attestation # chip; scheduledDate + notes pehle se show.
- CaseExpensesLedger: expenses card ko `id="expenses"` anchor (list ke
  Expense quick action ke liye).
- Shared additive edits (owned scope se bahar, sirf additive):
  `src/lib/office/types.ts` — CaseDetail gains setId/set/setName/
  setMissingWarning/hasUnseenWarning/isUrgent/courierNumber/
  agreedAmountRemarks/boardAttestationNumber/clientPictureUrl/clientPictureType +
  new types FilingCaseDetail/CaseFileItem/CategorySetWithSteps/
  CaseRemarkItem/DiscountRequestItem/BonusRequestItem.
  `src/lib/office/labels.ts` — STATUS_LABELS/STYLES mein WAITING_FOR_FILE +
  WAITING_FOR_PRINTING (naye workflow statuses ke liye).
Verification (ENV RULE — repo mein kuch install nahi): fresh copy /tmp/w4b
(repo sans node_modules rsync; fresh `npm install --no-audit --no-fund`),
`npx prisma generate` OK, `npm run typecheck` ZERO errors (latest repo state
incl. other agents' files), `next lint` on all touched files clean.
NOT committed, per instructions.
Caveats:
- "Dates generate karein" button cashier/atta ko dikhta hai per brief, lekin
  API office:attestation:write mangta hai (admin bypass) — bina permission
  ke 403 "Unauthorized" message dikhega.
- Courier queue "payment clear" backend simplification waisi hi (Wave-4).
Next step for the next agent:
- Real DB ke sath poora N7 flow smoke test (create → payment receive →
  filing files → printing → attestation steps + FINAL → courier slip), aur owner se
  confirm: cashier/atta ko generate-dates permission deni hai ya button
  ghata dein.

## [2026-10-08] Agent: Kimi (orchestrator + 7 coder waves) — Wave 2 COMPLETE (06_NEW_REQUIREMENTS.md N1–N11)
Done (all waves, typecheck+lint green in /tmp/final clean env, prisma validate green):
- N1 AdminNav direct office items; N2 office creation with inline users/roles API+UI; N3 floating buttons hidden on /admin+/office.
- N4 roles filing/printing/atta/courier + permissions; N5/N6 date engine (date-engine.ts, hijri.ts, board-attestation.ts, rnumber.ts) + set APIs + holidays/date-pool CRUD + setup panels; N7 dept workflow (files, statuses, remarks, urgent, queues, filing-limited view, courier in-app viewer); N8 discount/bonus flows + office expenses accounting; N9 finance rules + isolation (office:cases:read-all) + DepartmentLink APIs/UI; N10 seed updated; N11 `impossible` file in repo root.
- Integration fix by orchestrator: generate-dates route now allows atta/payments:verify; BotChatWidget lint warning fixed.
Verification: `npm run typecheck` exit 0, `npm run lint` exit 0, `npx prisma validate` valid. `next build` NOT run (needs real DATABASE_URL at prerender — pre-existing).
Next step (owner): on real DB run `npx prisma migrate deploy` + `npm run db:seed:office`, fill 2019 pool via Setup panel, smoke-test full chain. See repo-root `impossible` file for limitations.

## [2026-10-08 10:04] Agent: Claude (subagent, AI-first date engine mission) — Wave 2026-10: N5/N6 AI-FIRST rework (docs 06)

Task: owner ka asli mutalba — date engine AI-FIRST ho: AI research ker ke DECIDE
kare (Pakistan working day, city closure, embassy closure, Saudi working day,
city choice), har verdict record ho (admin edit/delete ker saky), aur 2019 ki 30
working dates AI research ker ke pool mein bhare.

Done:
- NEW `src/lib/office/ai-dates.ts` — AI research layer (callBotJson + DeepSeek
  key from SiteSettings, same pattern as working-day.ts):
  `aiVerdict(dateISO, question)` with questions PAKISTAN / CITY
  (Islamabad/Quetta/Gujrat/Lahore closure due to incident/preparation/strike/
  local holiday) / EMBASSY (embassies in Islamabad closed/suspended) / SAUDI
  (Fri+Sat weekend + Founding Day 22 Feb, Eids, National Day 23 Sep);
  `aiChooseMofaCity` (AI returns {city, reason}, priority Islamabad → Gujrat →
  Lahore, admin table cross-check, skipped cities recorded as closures);
  `aiResearchWorkingDates(year, count, excludeDates)` batch researcher with
  validation (right year, Mon–Fri, not excluded, not a known PAKISTAN closure).
  CACHING: AI closures upsert into HolidayClosure (reason prefixed "AI:" —
  admin Holidays panel mein show hoti hain, edit/delete-able; admin rows bina
  "AI:" prefix ke MANUAL hain aur kabhi overwrite nahi hote); Pakistan verdicts
  WorkingDayCache mein (source "AI"; MANUAL rows win). Ek AI call 14-din ka
  closure scan karta hai aur poora window cache ho jata hai. Fallback SIRF jab
  key missing / call fail / invalid JSON → deterministic weekend + table rule
  (console.warn ke sath).
- `src/lib/office/date-engine.ts` AI-FIRST: har step formula (BORD dono
  families, UV/QR ibcc, SPECIAL_MOOFA city via AI, SAUD_MBC Islamabad+embassy+
  Tue–Fri, MOOFA_SAUD Saudi Sun–Wed, BMFQ_VER/MOH_ATTA/CPLS_ATTA/APAC_ATTA/
  NEVTCC) ab har candidate day ko ai-dates se validate karta hai (scopes
  parallel Promise.all — ek window ≈ ek AI round-trip). Purane pure functions
  (loadClosures/isBlockedDay/firstWorkingDayWith) fallback layer ke tor par
  rakhe gaye. generateSetDates signature/contract waisa hi (pending reasons,
  transaction persist, board attestation sirf aik dafa). 2019 random pick se PEHLE agar
  pool < 30 → aiResearchWorkingDates se auto-fill + WorkingDatePool upsert.
- `src/app/api/office/setup/date-pool/route.ts`: GET ?suggest=1 ab AI-first
  (source:"AI" suggestions), fail par purana deterministic scan fallback.
- NEW `scripts/ai-fill-date-pool.ts` (args: year, target) — live DB par CHALAYA:
  `npx tsx scripts/ai-fill-date-pool.ts 2019 30` → **Pool 2019: 30/30**, tamam
  30 entries AI-researched (note "AI: normal working <weekday>"), saari Mon–Fri,
  months mein spread, koi known holiday nahi. Exit 0. Koi date manually nahi
  dali gayi.
- Live AI E2E (real DB + real DeepSeek): PK verdicts 2019-08-14 / 2019-06-05
  MANUAL seed table se sahi closed; 2019-05-27 PAKISTAN/CITY/EMBASSY scans
  source "AI"; Saudi 2019-09-23 = AI ne closed kaha (National Day) aur
  HolidayClosure mein AI row upsert ki (ye date seed table mein nahi thi);
  city choice 2019-05-27 → ISLAMABAD (source AI). Formula chain live:
  SPECIAL_MOOFA 2019-05-07 ISB → SAUD_MBC 2019-05-09 (Thu) → MOOFA_SAUD
  13-05-19 (Mon) → BORD(QR) 2026-10-08+5 → 2026-10-13. AI cache ab: 3 AI
  HolidayClosure rows + 37 WorkingDayCache rows.
Verification: `npm run typecheck` exit 0 (clean copy /tmp/aiwork — repo
node_modules is fuse FS par stub hai, ENV RULE ke mutabiq; rsync se latest repo
state incl. doosre agent ke files).
Half-done / caveats:
- deepseek-v4-pro reasoning model hai: latency 30–240s per call, aur kabhi
  kabhi 90s timeout ya empty-content (reasoning ne poora token budget kha jata
  hai) — us waqt FALLBACK chalta hai + console.warn. Pehli dafa uncached dates
  par generateSetDates minutes le sakta hai: generate-dates / set / payments
  routes mein `maxDuration` export NAHI hai (default ~10–60s platform ke hisab
  se) — **agla agent/owner in routes par `export const maxDuration = 300`
  add kare** warna pehli AI generation time out ho sakti hai (cache bharne ke
  baad instant).
- City-choice direct {city,reason} call is model par flaky hai; middle layer
  per-city AI scans se city derive karta hai (phir bhi AI, cached) — table sirf
  aakhri fallback.
Files touched:
- src/lib/office/ai-dates.ts (NEW), src/lib/office/date-engine.ts (rework),
  src/app/api/office/setup/date-pool/route.ts (AI suggest), scripts/ai-fill-date-pool.ts (NEW),
  docs/office-module/05_AGENT_LOG.md (this entry).
Next step for the next agent:
- `export const maxDuration = 300` on generate-dates / set / payments routes;
  phir live DB par poora set-generation smoke test (case + payment + set).

## [2026-10-08 18:07] Agent: Kimi (UI coder, subagent) — Wave 7: owner complaint fix (06 N1 continuity + N2/N3 review)

Task: owner complaint "admin k UI meri requirements k mutabiq nahi hua" — /office/*
pages super admin ko alag-setup jaisi OfficeNav header ke sath dikh rahe thay.

Done:
- N1 FIX: `OfficePageFrame` ab `admin.role === "admin"` par wahi `AdminNav`
  render karta hai jo admin panel par hai (same logout handler reuse), taake
  office options click karne par ek continuous admin panel mehsoos ho.
  Office-role users (booking/cashier/filing/printing/atta/courier) ke liye
  `OfficeNav` (apna brand + department links dropdown) bilkul waisa hi.
  AdminNav mein office items pehle se direct mojood hain (Wave-2), isliye
  koi secondary tab row zaroori nahi.
- N1 review: AdminNav ke office items `overflow-x-auto` nav ke andar hain —
  mobile par layout nahi tootta (item 2 of brief, no change needed).
- N2 review: `/office/setup` create card multiple inline user rows (naam,
  email, password show/hide, role dropdown — tamam 7 roles incl. filing/
  printing/atta/courier) ek hi submit mein bhejta hai; API `POST
  booking-offices` `users[]` ko ek transaction mein banata hai (verified,
  touched nahi). Mojooda office mein `OfficeUsersEditor` se user add hota
  hai. Sab pehle se sahi implemented — koi gap nahi mila.
- N3 review: `BotChatWidget` (`if (!enabled || hidden) return null` —
  hidden = /admin ya /office) aur `FloatingHomeButton` dono /admin + /office
  par render nahi hote. `SubmitQuestionModal` sirf CoursePageView ka
  confirmation modal hai (koi floating trigger nahi). Verified, no change.
- Polish: `/office` dashboard "Recent cases" empty state — icon + Roman-Urdu
  hint ("Naya case banane ke liye oopar 'New case' par click karein").
Files touched:
- src/components/office/OfficePageFrame.tsx (AdminNav for super admin),
  src/app/office/page.tsx (empty state polish),
  docs/office-module/05_AGENT_LOG.md (this entry).
Verification (ENV RULE — repo node_modules fuse FS par unstable hai):
- Fresh copy /tmp/w7 (repo sans node_modules), `npm install` OK,
  `npx prisma generate` OK, `npm run typecheck` EXIT 0 (0 errors),
  `npx next lint` dono touched files par clean. NOT committed.
Next step for the next agent:
- Live DB par owner-flow smoke test: super admin login → admin nav se
  Cases/Setup click → header ka continuity check.

## [2026-10-08 19:38] Agent: Kimi (coder, subagent) — Wave 8: owner fixes (tx timeout + panel speed + toast popups)

Task: teen owner complaints — (P1) booking-office create par Prisma interactive
transaction "Transaction not found / old closed transaction" error, (P2) admin
panel bohot slow (AI date generation request path mein), (P3) har success/info
message popup toast ho (auto-close, hover pause, close button).

Done:
- P1 root cause: `prisma.$transaction(async (tx) => ...)` ka default 5s
  `timeout` remote DB (ap-southeast-1) + bcrypt hashing + multiple writes ke
  sath khatam ho jata tha — tx mid-flight close, phir `findUnique` "transaction
  not found". FIX: tamam 11 interactive transactions (bonus-requests,
  discount-requests, office-expenses x2, cases POST, cases/[id]/files POST,
  setup/booking-offices POST, booking-offices/[id]/users POST, commission.ts,
  date-engine.ts persist phase, profit-share.ts) ko `{ maxWait: 10000,
  timeout: 30000 }` options diye. Array-style `$transaction([...])`
  (commissions/route.ts) untouched.
- P1 bcrypt: `createOfficeUser` (src/lib/office/office-users.ts) ab pre-hashed
  password leta hai — naya `hashOfficeUserPassword` helper + dono callers
  (booking-offices route `Promise.all(users.map(...))` tx se PEHLE,
  booking-offices/[id]/users route) hashing transaction ke bahar karte hain.
  Tx time ab pure DB work.
- P2a: `activateWorkflowOnFirstPayment` (workflow.ts) ab sirf fast status
  update karta hai aur `{ datesNeeded }` return karta hai; AI-heavy
  `generateSetDates` dono payment routes (payments/route.ts POST direct
  RECEIVED, payments/[id]/route.ts PATCH verify) mein
  `after(async () => { try { await generateSetDates(caseId) } catch ... })`
  se background mein schedule hota hai — response foran return. Fast DB work
  (evaluateCaseCompletion, attestations route) awaited hi rakha.
- P2b: cases/[id]/set/route.ts pehle se sirf RECEIVED payment hone par
  generation await karta tha — acceptable per brief, no change.
- P2c: /admin/login page ka `/api/office/setup/department-links` fetch (logged-
  out par 401) hata diya — sirf static hint "Department links admin se hasil
  karein". OfficeNav links dropdown ab LAZY fetch karta hai sirf pehli dafa
  dropdown khulne par, state mein cache (har page load par nahi).
- P2d: dashboard route (groupBy + 3 parallel queries) aur cases list
  (`unseenWarningCaseIds` pehle se ek batched `in: caseIds` query) mein N+1
  nahi mila — verified, no change.
- P3: naya `src/components/Toast.tsx` — fixed top-right z-[100] popup,
  4s auto-dismiss, hover par timer PAUSE (remaining-time logic), hover hatne
  par resume, close button, thin progress bar; kinds success (emerald) /
  error (red) / info (slate). Naya `src/hooks/useToast.tsx` (toast, showToast,
  clearToast, ToastElement).
- P3 sweep: inline emerald banner pattern (`{message && (<div...>)}`) HATA kar
  Toast popup lagaya — admin/page.tsx, admin/settings/page.tsx (+
  SiteSettingsPanel), SubAdminPanel, VisitorTrackingPanel, BotAdminPanel,
  office setup page (+ SetupPanels, WorkingDayPanel, HolidayPanel,
  DatePoolPanel, DepartmentLinksPanel), office ledger page (+ Salaries/
  CompanyExpenses panels), office payments page, office cases/[id] page,
  FilingCaseView. `onMessage` prop types widened: `(message, kind?: ToastKind)`.
  API failure messages ab `kind="error"` toasts hain; existing `setMessage`
  call sites kept (wrapper same name). Logic unchanged — sirf display.
Files touched: upar listed sab + docs/office-module/05_AGENT_LOG.md (this entry).
Verification (ENV RULE — repo node_modules fuse FS par npm install NAHI):
- Fresh copy /tmp/fix1 (rsync repo sans node_modules/.git), `npm install
  --no-audit --no-fund --ignore-scripts` OK, `npx prisma generate` OK,
  `npm run typecheck` EXIT 0 (0 errors, baseline bhi green tha),
  ESLint (project .eslintrc.json, next/core-web-vitals + next/typescript)
  tamam ~35 touched files par clean (0 warnings/errors). NOT committed.
Next step for the next agent:
- Live par smoke test: office create with users (tx timeout fix), payment
  RECEIVED verify (response instant, dates background mein), toast hover
  pause behavior. Vercel par `after()` fluid-compute ke sath kaam karta hai —
  self-hosted dev server par bhi chale ga, lekin background completion ki
  guarantee sirf Vercel par hai.


---

## 2026-10 (functional fixes wave — office module owner brief F1–F6)

Scope: sirf owned files — src/app/api/office/**, src/lib/office/date-engine.ts,
src/lib/office/workflow.ts (koi change nahi), src/app/office/cases/page.tsx,
src/app/office/cases/new/page.tsx, ye log. Commit NAHI kiya.

Done:
- F1 admin status change: `cases/[id]/status/route.ts` — role==="admin" ab
  PATCH se case ko KISI bhi valid CASE_STATUSES par set kar sakta hai (CANCELLED
  bhi), lekin note/remarks wajah LAZMI hai (warna 400 "Status change ki wajah
  (note/remarks) lazmi hai"); note OfficeAuditLog ke `after.note` mein store
  hota hai. Baqi roles ka behavior unchanged (CANCELLED ab bhi admin-only,
  attestation office forward flow wesa hi).
- F2 complete-all: NAYA endpoint
  `POST /api/office/cases/[id]/attestations/complete-all`
  (`attestations/complete-all/route.ts`). Guard: office:cases:read session +
  office:atta:write YA office:attestation:write (admin role dono cover).
  Pehle ATTA department ka stepKey="FINAL" CaseFile check — na ho to 400
  "Pehle final file upload karein". Phir ek transaction ({maxWait:10000,
  timeout:30000}) mein tamam CaseAttestation rows status=DONE (completedDate
  sirf jahan null), phir evaluateCaseCompletion(id, tx) jo FINAL file dekh kar
  status=COMPLETED karta hai. Audit: action "case.attestations.complete-all".
  Response: `{ status, attestations }` (attestations with attestationType).
- F3 Mofa Saudi Sunday HATA DIYA: date-engine.ts `mofaSaudDate` ab sirf
  Mon/Tue/Wed allow karta hai (`allowedWeekdays: [1, 2, 3]` — pehle
  [0,1,2,3] Sun..Wed tha). Comment bhi update. Baqi engine identical.
- F4 category lazmi: cases POST mein categoryId ab REQUIRED — 400 "Category
  select karna lazmi hai"; phir exists + isActive validate ("Category nahi
  mili ya inactive hai"). new/page.tsx: label "Category *", `required`,
  amber border jab khali, aur submit se pehle client-side check (same Roman-
  Urdu message).
- F5 expense modal on cases LIST: page.tsx ka Expense quick action ab detail
  page link ki jagah inline MODAL kholta hai — amount, description,
  expenseDate (default aaj) → POST existing `/api/office/cases/[id]/expenses`
  (JSON {amount, description, expenseDate}); success/error Toast popup
  (`useToast` + `components/Toast.tsx` reuse). Visibility sirf role==="admin"
  ya office:expenses:write permission (cashier preset mein hai — covered).
- F6 performance: `export const preferredRegion = ["sin1"];` tamam 38 office
  API route files mein (imports ke turant baad) — DB Supabase ap-southeast-1
  ke qareeb. maxDuration=300: files (60→300, video/pdf upload) aur
  payments/route.ts (60→300); set/generate-dates/payments-[id]/date-pool
  pehle se 300 the. Cases list API trim: GET ab local slim include use karta
  hai — attestations ka sirf {id,status,completedDate,type.name} select,
  payments ke sirf totals wale 4 scalar fields, expenses/ledger kabhi nahi;
  response rows se raw `payments` array hata diya (totals computed rehta hai;
  list page sirf totals/badges use karta hai — CaseRow shape compatible,
  `payments` type pehle bhi optional nahi tha lekin list page use nahi karta
  tha). POST create response unchanged (caseListInclude).
Files touched: cases/route.ts, cases/[id]/status/route.ts,
  cases/[id]/attestations/complete-all/route.ts (new),
  cases/[id]/files/route.ts, payments/route.ts, + preferredRegion insert in
  remaining 33 office route files, src/lib/office/date-engine.ts,
  src/app/office/cases/page.tsx, src/app/office/cases/new/page.tsx, ye log.
Verification (ENV RULE — repo par npm install NAHI):
- Fresh copy /tmp/func (rsync sans node_modules/.git/.next), npm install
  --no-audit --no-fund --ignore-scripts OK, npx prisma generate OK,
  `npm run typecheck` EXIT 0 (0 errors). Note: dusre agent ka payments
  page.tsx mid-edit ek transient VerifyResult error dikhaya tha — unka fix
  aane ke baad re-sync karke dobara typecheck green. NOT committed.
Next step for the next agent:
- Live smoke: admin status change with note (audit log mein note), attestation
  complete-all button flow (FINAL file ke baghair 400), list-page expense
  modal (admin + cashier), mofaSaud regenerated dates Mon–Wed only.

## [2026-10-08 20:05] Agent: Kimi (perf engineer, subagent) — Wave 9: admin panel speed (region pinning + JWT fast auth + session cache + mobile/skeleton pass)

Task: owner complaint "har button/option par click karen to bahot time wasting
kerta hai" — DB Supabase pooler ap-southeast-1, Vercel functions US-East → har
DB round trip ~200ms+ aur har request/page par multiple. Missions P1–P5 (sirf
apni owned files; api/office/** aur office cases doosre agents ke paas).

Done:
- P1 region pinning: `export const preferredRegion = ["sin1"];` tamam 8 owned
  route files mein (api/auth/login, logout, me + api/admin/bot-conversations,
  bot-training, bot-training/learn, users, visitors) — ab function Singapore
  ke qareeb chalegi, DB latency ~200ms+ → single-digit ms expected.
- P2 per-request DB hit khatam: `requirePermission` (src/lib/auth.ts) ab JWT
  session (getSession) se validate karta hai BINA prisma query ke — login
  route pehle se role/permissions/bookingOfficeId JWT mein embed karta tha
  (verify kiya). Safety valve: JWT `iat` 15 minute se purana ho (ya iat
  missing) to ek dafa fresh DB lookup (getFreshAdminSession) — isActive=false
  ya permissions revoke par 401/403 pehle jaisa hi. Caller behavior identical
  (same throw "Unauthorized"/"Forbidden", admin role bypass unchanged).
  `getFreshAdminSession` /api/auth/me ke liye waise hi (DB hit allowed).
  Impact: har admin/office API call par ~1 DB round trip (200ms+) bacha.
- P3 client waterfalls: `src/lib/admin-session-client.ts` mein module-level
  60s TTL cache + in-flight dedup PEHLE SE maujood tha (verify kiya);
  logout invalidation (clearCachedAdminSession) admin/page.tsx,
  AdminPageFrame, OfficePageFrame sab mein wired hai — koi page /api/auth/me
  minute mein ek se zyada fetch nahi karta. No change needed.
- P4 mobile-friendly pass (owned pages): office dashboard header buttons ab
  mobile par full-width stacked (`flex-col sm:flex-row`); admin/page.tsx ke
  Q&A action rows (Publish Answer/Delete, Update/Cancel, Add Question/Cancel)
  aur course modal footer mobile par full-width stack; payments verify buttons
  + ledger/finance tab & preset buttons min 40px touch target. Grids/tables
  pehle se stack + overflow-x-auto the (verified); AdminNav/OfficeNav 360px
  par icon-only + overflow-x-auto theek (verified, no change).
- P5 loading feel: blank/spinner areas ko animate-pulse skeletons se replace —
  office dashboard (4 stat cards + status pills + recent-case rows),
  ledger main table (skeleton rows), Salaries aur CompanyExpenses panels
  (naya loading state + skeleton rows — pehle fetch ke doran ghalat "Koi
  entry nahi" flash hota tha), finance report (stat grid + dono table
  skeletons), payments queue (3 skeleton cards). OfficePageFrame loading par
  AdminPageFrame jaisa nav skeleton. Logic/permissions outcomes zero change.
Files touched: src/lib/auth.ts, src/app/api/auth/{login,logout,me}/route.ts,
  src/app/api/admin/{bot-conversations,bot-training,bot-training/learn,users,
  visitors}/route.ts, src/app/admin/page.tsx, src/app/office/page.tsx,
  src/app/office/ledger/page.tsx, src/app/office/finance/page.tsx,
  src/app/office/payments/page.tsx, src/components/office/OfficePageFrame.tsx,
  docs/office-module/05_AGENT_LOG.md (this entry).
Verification (ENV RULE — repo mein npm install NAHI):
- /tmp/perf fresh rsync (sans node_modules/.git) + `npm install --no-audit
  --no-fund --ignore-scripts` OK, `npx prisma generate` OK,
  `npm run typecheck` EXIT 0 (0 errors), ESLint tamam 21 touched files par
  clean (0 warnings/errors). NOT committed.
Next step for the next agent:
- Deploy ke baad Vercel function logs mein region confirm karein (sin1) aur
  admin panel TTFB compare karein. 15-min stale-JWT fallback ka smoke test:
  kisi sub-admin ko deactivate kar ke ~15 min baad uske API calls 401 hone
  chahiye (pehle foran nahi — documented trade-off).
## [2026-10-08 21:30] Agent: Kimi (senior UI/UX engineer, subagent) — Wave 10: case detail page WORLD-CLASS redesign (owner: "bahot gatya UI, bahot complicated")

Task: owner verdict — case detail page endless stacked cards, complicated.
Goal: kamal ka UI, thori space mein maximum kaam, 100% functionality survive.
Owned files only (page.tsx + components/office/case/** + new components/ui/**);
koi API / lib / nav file touch nahi. ExtraAmountPopup import path same, file
unedited.

New structure (page.tsx rewrite):
- Sticky top command bar (CaseCommandBar): back button, case number + URGENT
  badge + colored status pill + printed chip, client name, category / set /
  board-attestation chips; right: role-aware actions (urgent toggle, extra-amount
  decide button + ExtraAmountPopup).
- CaseStepper: New → Payment → File → Printing → Attestation → Completed →
  Delivered, case.status se derived, done = emerald check, current = primary
  ring; vertical on mobile; CANCELLED par red notice.
- CaseWarningStrip (sirf jab warning ho): set-missing red banner (+ deep-link
  button attestations tab), unseen-remarks amber banner (detail.hasUnseenWarning,
  + remarks tab deep-link), generate-dates pendingReasons amber box (state page
  par lift ki — pehle CaseSetCard local thi).
- Tabbed body (6 tabs, lazy-mount + keep-mounted so internal state bache):
  Overview (client info + edit + picture viewer, money stat tiles + agreed
  remarks, contacts/addresses compact inline add), Payments (claimed-remaining
  accept/edit strip, add-payment form + verify queue + slip links, commission
  change + extra-share % + remaining claim), Attestations & Dates (set picker
  dimmed logic, generate-dates, merged steps table: status select / sched+done
  dates / attestation forward buttons / remove-PENDING / add-attestation, printed
  toggle + manual case status, expected-printing tile), Files (per-department
  collapsible sections, upload rows, ATTA per-step + prominent FINAL uploader,
  in-app CaseFileViewer, NAYA green "Saari attestations complete karein" button
  — confirm dialog → POST /api/office/cases/[id]/attestations/complete-all,
  error par API ka toast, success par reload; visible atta/attestation:write/
  admin), Remarks (chat-style bubbles, targets chips, mark-seen), History /
  Finance (profit finalize alert, expenses editor id="expenses" anchor same,
  ledger table desktop + card list mobile, audit log admin, discount + bonus
  request/decide modals).
- FilingCaseView bhi same design language mein (sticky mini command bar +
  SectionCards + skeleton) — limited payload waisa hi.
- New presentational primitives: src/components/ui/SectionCard.tsx (icon +
  title + count badge + actions), StatTile.tsx, EmptyState.tsx (Roman-Urdu
  hints), Skeleton.tsx (SkeletonRows/SkeletonTiles — spinner ki jagah).
- Mobile-first: tab bar horizontally scrollable, min 40px touch targets,
  tables → flex/card lists, grids stack. Palette same (white cards, slate
  borders, primary-600, emerald/red/amber semantics), Lucide only, no emoji.

Functionality survival (checklist — sab verified grep + line-by-line port):
urgent toggle, extra-amount decide popup (header + payments flow dono),
remaining accept/edit + booking claim, commission change w/ reason + extra
share % + half/final credited info + commission==0 hint, profit-share finalize
alert, case info edit (multipart picture PATCH, categories lazy fetch, r/reg
lazmi validation), agreed-amount remarks, contacts/addresses add/remove,
payments add (multipart + slip) + verify received/not-received/bogus + date/
amount inline edit + delete rules + needsExtraDecision popup, set select
(dimmed + reason) + generate-dates + pendingReasons, printed toggle + manual
status (CANCELLED admin-only), per-attestation status/dates/notes display +
attestation forward-only buttons + remove PENDING + add attestation, board attestation
chips, expected printing date, files 4 departments (printing sees filing
files, courier sees printing+atta in viewer) + upload + FINAL + delete rules,
remarks list/create/mark-seen, expenses add/remove + total, ledger entries,
audit log, discount request/decide (COMMISSION/PROFIT/PARTIAL), bonus
request/decide. Tamam toast messages Roman-Urdu verbatim. Single detail fetch
jaisa pehle; files/remarks/discount/bonus fetches tab first-open par (lazy),
koi naya waterfall nahi.
Deleted (logic upar tabs mein port): CaseHeader, CaseInfoCard, CaseMoneyCard,
CasePayments, CaseAttestations, CaseSetCard, CaseFilesCard, CaseRemarksCard,
CaseContacts, CaseExpensesLedger, CaseDiscountCard, CaseBonusCard.
CaseFileViewer unchanged.

Files touched: src/app/office/cases/[id]/page.tsx,
  src/components/office/case/{CaseCommandBar,CaseStepper,CaseWarningStrip,
  CaseOverviewTab,CasePaymentsTab,CaseAttestationsTab,CaseFilesTab,
  CaseRemarksTab,CaseHistoryTab,FilingCaseView}.tsx (new/rewritten),
  12 purane card files delete, src/components/ui/{SectionCard,StatTile,
  EmptyState,Skeleton}.tsx (new), docs/office-module/05_AGENT_LOG.md (this entry).
Verification (ENV RULE — repo mein npm install NAHI):
- /tmp/redesign fresh rsync (sans node_modules/.git) + `npm install --no-audit
  --no-fund --ignore-scripts` OK, `npx prisma generate` OK,
  `npm run typecheck` EXIT 0, ESLint (legacy .eslintrc.json) page + case/** +
  ui/** par EXIT 0 (0 errors, 0 warnings). NOT committed.
Next step for the next agent:
- Browser smoke test har role se (booking/cashier/attestation/atta/courier/
  filing): tab switches, stepper mapping (IN_PROCESS/PRINTED → Printing/
  Attestation), complete-all button (API route dusre agent ki — FINAL file
  missing par error toast, success par COMPLETED), mobile 360px par tab scroll
  + command bar wrap.

## Wave 11 (2026-10-09) — Owner final polish: status flow + live + notifications
- Exact 12-step status flow implemented (FIRST_PAYMENT_PENDING → … → MUSADIQA_VERIFIED),
  ATTESTATION phase dynamic via Case.currentAttestationId; legacy keys mapped in live DB.
- Admin status dropdown inside cases LIST rows (shared CaseStatusSelect, note lazmi,
  attestation-jump side effects); detail page bulky stepper replaced with slim
  CaseStatusHeader (chip + Step X of 12 + next-step hint).
- Finance: partner auto-distribute on every RECEIVED payment (admin remainder explicit);
  commission entries carry memberId of case creator (50% first payment / 50% completion).
- Notifications (Notification table + bell + 20s poll), nav-counts badges (30s),
  useLiveRefresh (15s visible polling + focus + office:changed) on list/detail/dashboard/
  payments/ledger. Websockets deliberately replaced with polling (serverless).
- Booking office filing-file visibility behind per-case admin toggle
  (filingFilesVisibleToBooking); booking navbar Links dropdown admin-only.
- Speed: case-detail Promise.all + lazy /audit endpoint; hover prefetch; silent reloads.
- Verified: tsc 0, lint 0, next build exit 0 (real DB). Pushed as ca6bc1b.

## Wave 12 perf notes (Agent P — API/route latency)
- `cases/[id]/status` PATCH ab slim response deta hai: `{ ok, status,
  currentAttestationId, isPrinted, message }` — full `loadCaseDetail` (heavy
  multi-query) skip. Audit log + notifications ab parallel (Promise.all).
  ⚠️ UI DEPENDENCY: `CaseAttestationsTab.tsx` ka shared `call()` helper
  `onUpdated(res.data)` karta hai — "Mark printed" button `/status` PATCH ko
  full CaseDetail samajhta tha. Us caller ko ab live-refresh/reload par shift
  karna hoga (CaseStatusSelect already response ignore karta hai — safe).
- `cases/[id]` PATCH: full detail response deliberately KEPT — 3 UI callers
  (CaseCommandBar.toggleUrgent, CaseOverviewTab save + saveAgreedRemarks)
  `onUpdated(res.data)` par depend karte hain. Sirf audit-log + financials
  recompute parallelize kiye. Slim shape tabhi safe jab ye callers local
  state + live refresh par shift hon.
- `cases` GET list: count+findMany already Promise.all, selects already
  minimal, take=50 — sirf explicit `Cache-Control: no-store` add (dono
  filing/normal paths, shape unchanged).
- `auth/me`: ab JWT-cheap — fresh token (<15 min, same rule as
  requirePermission) seedha signed JWT se session return, ZERO DB query;
  stale token par DB fallback. Har page/frame load par ek cross-region
  round trip bacha.
- `courses` GET: `getFreshAdminSession` (har request par DB) → JWT fast path
  + 15-min staleness DB fallback. Public visitors pehle bhi DB-free the;
  admin ab bhi 15-min window mein DB-free.
- `admin/bot-conversations` GET: expired-cleanup aur list query parallel.
- `admin/bot-training` GET: conflict detection ka normalizeQuestion O(n^2) →
  O(n) precompute.
- `next.config.ts`: `poweredByHeader: false`,
  `experimental.optimizePackageImports: ["lucide-react"]`.
- PageFrames (Office/Admin) verify: koi double auth fetch NAHI — 60s module
  cache + inflight dedupe + cached session par instant render. No change.
- NOT fixed (env/infra limits): (1) Vercel `preferredRegion: ["sin1"]` sirf
  Pro plan par enforce hota hai — Hobby par function kisi bhi region mein
  uth sakta hai, phir Supabase (agar ap-southeast-1 hai) tak har query
  cross-region hoti hai. Agar plan Hobby hai to ye akela sab se bara
  remaining latency source hai. (2) Cold starts: Prisma + jose bundle ka
  init ~300-800ms; tiny-DB pages bhi cold start pay karte hain — sirf
  traffic/warming se kam hota hai. (3) `bot-conversations` GET 50
  conversations ke tamam messages include karta hai (UI shape dependency —
  trim karne ke liye UI change chahiye).
- Verify: /tmp/verifyP rsync + npm install + prisma generate + tsc --noEmit
  → meri files mein 0 errors. Ek unrelated error `scripts/recompute-finance.ts`
  (untracked, doosre agent ka in-progress finance script) — scope ke bahar.

## Wave 13 perf (W13.1, W13.2, W13.4)

- **W13.1 — Sliding JWT refresh (persistent slowness ka ROOT CAUSE fix).**
  Login JWT ka `iat` sirf ek dafa set hota tha; 15 minute ke baad
  `requirePermission` ka fast path expire ho jata tha aur baqi 7 din tak HAR
  API call cross-region DB query pay karti thi (Supabase ←→ Vercel, ~200ms+
  per query). Client har page navigation par `/api/auth/me` call karta hai
  (60s client cache) — is liye stale path ab fresh DB session ke baad
  `refreshSessionCookie(response, fresh)` se naya JWT (naya `iat`, same
  claims) set kar deta hai. Active user ka token hamesha fresh rehta hai →
  baqi sab API calls zero-DB fast path. Cookie options (admin_session,
  httpOnly, secure prod, sameSite=lax, maxAge 7d, path=/) ab shared constant
  `SESSION_COOKIE_NAME` / `SESSION_COOKIE_OPTIONS` (src/lib/auth.ts) mein —
  login route bhi wohi use karta hai.
- **W13.2 — Mutations instant feel:** tamam hot office routes mein audit-log
  insert (`logOfficeAction`) aur notifications (`notify*`) ab
  `next/server` `after()` block mein — mutation response business write
  commit hote hi return hota hai, audit/notify platform post-response await
  karta hai. Business writes (case/payment update, recomputeCaseFinancials,
  autoDistributeOnPaymentReceived, status side effects, R2 upload) request
  path mein hi rehte hain. Cover: cases status PATCH, case PATCH, payments
  POST + PATCH, expenses POST/DELETE, remarks POST, attestations
  POST/PATCH/DELETE + complete-all, files POST/DELETE, discount-requests
  PATCH (ACCEPT + REJECT), bonus-requests POST + PATCH (ACCEPT + REJECT).
- **W13.4 — Infra note (owner ke liye):** `preferredRegion = ["sin1"]` code
  mein already hai, lekin Vercel **Hobby plan par bhi dashboard se region
  free set ho sakta hai**: Project → Settings → Functions → Region →
  **Singapore (sin1)**. Ye sab se bara free speed win hai — function aur
  Supabase DB same region mein hon to har query ka cross-region latency
  (~200ms+) khatam ho jata hai.

## Wave 14 (2026-10-09) — Expense/payout UX + auto recompute
- Expense reason optional (route + modal); cases list rows show expenseSummary
  (count/total/reasons tooltip); finance expenses rendered red.
- Auto recompute: case expense + office expense changes re-finalize profit-share
  distributions in after() (snapshot percents honored); payment auto-distribute
  already live — manual re-calculate button no longer needed anywhere.
- PayoutRequest accept flow: admin/cashier Pay → PENDING + member notification;
  office holder Accept writes PAYOUT ledger (system entry) / Reject leaves it.
- Status note optional; set-missing warning scoped to PRINTED/ATTESTATION;
  new-case form optional set select per category (setId on create).
- PayoutRequest migration applied live; tsc 0, lint 0, build exit 0. Pushed 1e6d171.

## Wave 15 (2026-10-09) — Office expense share-formula correction + booking nav
- **W15.1 — Formula correction:** finalizeProfitShare pool ab
  `received − case expenses` ONLY (office expenses pool se REMOVED — purana
  formula har case par N-times deduct karta tha). office-expenses POST ab
  PROFIT_SHARE office par per-member EXPENSE DEBIT rows likhta hai
  (amount × profitPercent/100; memberId set ho to full amount us member ko;
  remarks tag `Office expense share [<expenseId>]: <desc>`). DELETE in rows ko
  same tx mein delete karta hai; FIXED_COMMISSION/SALARY behavior unchanged.
  Wave-14 ka refinalizeOfficeCases() after() remove (pool ab office expenses
  par depend nahi karta).
- **W15.2 — Live fix:** scripts/fix-office-expense-shares.ts live run hua —
  step 1: 1 purani office-level EXPENSE debit row delete; step 2: 1 expense
  (135330 "Meta Ad") per-member allocate (2 members @ 25% → 33,832.5 each);
  step 3: 6/6 PROFIT_SHARE cases re-finalize. Re-run idempotent (0/0 skip).
  Member balances (Haroon Diploma Services): AW D aur Fan −44,182.5 → **8,370
  each** (25% shares of new pool sum 1,208,810 − per-share expense 33,832.5 −
  payouts 260,000); office-level (memberId null) balance −135,330 → 0.
- **W15.3 — Booking nav:** OfficeNav Finance tab ab role==="booking_office"
  ke liye bhi visible (scoped view page par already tha).
- tsc 0 errors.

## WAVE 16 (2026-10-11) — Finance perfection: due formula, privacy, multi-office clarity
- **Due bug**: finance/users + [memberId] — due = earning − expenseShare − wasool (EXPENSE debits pehle ignore ho rahe thay). Live verify: AW D & Fan dono due = 8,370.00 (wave-15 hand-verified number se exact match).
- **Badge bug**: nav-counts set-missing ab workflow.SET_WARNING_STATUSES import karta hai (PRINTED/ATTESTATION only). Live: 5 galat count → 0.
- **Privacy**: booking_office user sirf apna member data (finance/users own rows, [memberId] own only 403, ledger memberId force + memberBalances narrowed, office-expenses own office only, dashboard duesTotal=ownDue).
- **Finance page full rewrite** (Agent F): KPI strip → Offices cards → Users' accounts (office-wise grouped, expense share red, Pay modal) → pending payouts (status-only) → payments received → office expenses with per-member split. UserDrawer: Earning − Expense − Wasool = Due equation + 3 lists. Non-admin: MemberFinanceView (Mera account + accept/reject + own office expenses). [officeId] ledger admin-only + member summary strip.
- **Dashboard full rewrite** (Agent D): /office = "Offices" overview — admin totals strip + office cards (status chips, pending/received/dues) ; non-admin sirf "Mera due". Nav tab "Dashboard" → "Offices". Cases link ?officeId= (existing filter).
- **Integration fix**: office-expenses POST description optional (default "Office expense") — W14.1 consistency.
- No schema change; live DB verified clean (no null-member legacy rows).
- Verify: tsc 0, next lint 0, next build exit 0 (real DATABASE_URL). Commit: (this wave).

## WAVE 17 (2026-10-11) — Terminology rename (code + DB + AI date formula)
- Poora project rename per owner map; live DB categories/attestation types/sets/steps renamed; boardAttasNumber→boardAttestationNumber migration. Details in 06 §WAVE 17.

## WAVE 18 (2026-10-11) — Internal keys rename + department work UX
- stepKeys 13 rename (code + live CategorySetStep UPDATE); "ATTA"→"ATTESTATION" dept constant; role "atta"→"attestation_dept"; permission "office:atta:write"→"office:attestation-dept:write"; dept URL key "atta"→"attestation" (legacy alias accepted).
- BUG FIX: booking user + dept permission ab dept queues TAMAM offices ke saath dekhta hai (pehle caseScope own-office rokta tha); navbar mein Filing/Printing/Attestation/Courier tabs by permission; cross-office case detail = limited DeptCaseView + apne dept ka upload; files GET/POST dept-permission se cross-office; DELETE sirf full-access.
- Privacy: cross-office rows slim (no money/contacts), limited flag; files filtered to user's depts.
- Slim rows mein createdAt + currentAttestationId (integration patch).
- Verify: tsc 0, lint 0, build exit 0 (real DB).

## WAVE 19 (2026-10-11) — Department tabs pe pending-count badges
- nav-counts response + `deptCounts {filing, printing, attestation, courier}` — ek hi groupBy query (WAITING_FOR_FILE / WAITING_FOR_PRINTING / PRINTED+ATTESTATION / WAITING_FOR_COURIER); scoping wave-18 queue visibility ke mutabiq (admin/cashier ya dept permission → all offices; baghair permission → 0).
- OfficeNav dept tabs pe amber NavCountBubble (0 pe hidden, 99+ cap) — koi extra fetch nahi, wohi 30s poll.
- Verify: tsc 0, lint 0, build exit 0 (real DB).

## WAVE 20 (2026-10-11) — Badge instant-load + 5-round speed program
- Badge bug: useLiveRefresh mount par kabhi run nahi karta tha (pehla fetch 30s/click pe) — `immediate` option + nav-counts/bell mein enable; ab counts page load par FORAN.
- R1: 6 hot-path indexes (Case(office,created), Payment(caseId,status), LedgerEntry(member,type,direction), Notification(user,created), CaseFile(case,dept), CaseRemarkRecipient(target,seenAt)) — live applied + stale attas index renamed.
- R2: dashboard/finance batch round-trips kam (8 parallel, 0 extra).
- R3: R2 presign verified local (no network); setup-cache.ts (unstable_cache 60s + revalidateTag on all setup mutations) — categories/types/sets/dept-links/holidays/offices ab warm-cache se.
- R4: cases POST validations 4 sequential→1 cached batch; office-expenses allocation loop→createMany; payments autoDistribute+activateWorkflow parallel; ledger/payouts/salaries/bonus office lookups cached.
- R5 (reviewer audit): useLiveRefresh hung-fetch watchdog (45s) + queued-trigger; 4 raw-fetch mutations pe announceOfficeChange; case DELETE cascade 12 sequential→$transaction array (~1 round-trip); working-day fan-out 8-chunks. Reviewer verdict GO.
- Frontend dedup: har hook in-flight dedup; double post-mutation reloads removed (event-driven single silent refresh); case detail reload promise-sharing.
- Verify: tsc 0, lint 0, build exit 0 (real DB).

## WAVE 21 — Admin profit engine, dept commissions, filing UX, viewer/header fixes (commit: pending)
4 parallel agents (S backend, C backend, U1 finance UI, U2 cases UI):
- S: schema + migration 20261015120000_office_wave21 (Case.onlineVerificationNumber; CaseExpense/OfficeExpense.deductFromCommission; LedgerEntry.adminId+idx; DepartmentCommissionRule(admin×category×set, print/attestation amounts, setId '' = category-wide)). Finance route: optional range (no params = all-time), per-office `remaining` (Σ baqi), top-level + per-office `profit` object {received, caseExpenses, officeExpenses, commissions, profitShares, extraShares, salaries, bonuses, deptCommissions, adjustments, deductionsTotal, net}; ?officeId scopes profit. Expense flag matrix: FIXED_COMMISSION + flag=true → member-tagged EXPENSE debits (remarks `Commission expense [<id>]:` / `Commission expense share [<id>]:`, delete reverses); flag=false → stored only; PROFIT_SHARE unchanged (pool %age formula as before). dept-limited detail payload now carries boardAttestationNumber + onlineVerificationNumber; PATCH accepts onlineVerificationNumber.
- C: dept-commission.ts engine — findRule (exact set → category fallback), creditDeptCommission idempotent (remarks `<KIND> commission [<caseId>]`); triggers: files POST PRINTED transition, attestations PATCH complete, complete-all POST. Routes: dept-commissions/rules GET+PUT (grid replace, super admin), /summary, /entries, /payout (ledger:read/write guards — cashier preset compatible). Filing queue union: WAITING_FOR_FILE OR has FILING files → rows carry filingFilesCount + filingDone (pending-first sort); VERIFICATION_STICKER stepKey uploads sticker without workflow transition; r2 word (.doc/.docx) support; files GET +downloadUrl (ResponseContentDisposition attachment).
- U1: AdminProfitStrip (period pills All time/Current month/Last month/Custom PKT, hover deductions tooltip, click → ProfitBreakdownModal with 9 deduction lines + formula), OfficesGrid +Remaining (amber) + per-office Profit modal + hover deductionsTotal, DeptCommissions card (Earned/Paid/Remaining + Pay modal + Details drawer case-by-case), CashierDeptView branch, setup DeptCommissionGrid editor (per category + per set, printing/attestation amounts) in user create/edit.
- U2: DeptQueue rewrite — filing rows colored (pending amber / done emerald), inline upload modal (no navigation, announceOfficeChange + local flip), "Verification Sticker/Picture of student" button on all filing rows, done rows `N files ✓`; CaseFileViewer pdf.js removed → native iframe + Download button everywhere (downloadUrl); StickerChip in file lists; CaseHeaderStrip (sticky, every tab: caseNumber, client, Roll, Reg, category, status, Board Attestation #, Online Verification #); new-case BMFQ conditional Online Verification Number field.
- Verify: tsc 0 (whole tree), lint 0, build exit 0 (real DB, BUILD_ID E119NfLfZ4pXTj1CAfm0x). Migration applied live via prisma migrate deploy — "Database schema is up to date!".

## WAVE 21.1 — Admin profit double-count fix (commit: pending)
- Owner report: admin profit formula mein expenses twice/thrice minus ho rahe the.
- Root causes (finance/route.ts profit buckets ONLY — user formulas (finance/users, profit-share pool, commission) untouched):
  1. PROFIT_SHARE office ke office expenses bucket mein subtract ho rahe the jabke wo W15.1 per-member `Office expense share [id]` EXPENSE debits se members ke payout se pehle hi kat chuke hote hain → DOUBLE COUNT. Ab skip.
  2. FIXED_COMMISSION office ke deductFromCommission=true case/office expenses bucket mein subtract ho rahe the jabke wo `Commission expense [id]` / `Commission expense share [id]` member debits se recover ho chuke hote hain → DOUBLE COUNT. Ab skip.
  3. Company expenses (CompanyExpense) profit object mein kahin shamil hi nahi the → net overstated. Ab top-level bucket mein `companyExpenses` line add (per-office scoped profit mein 0 — attributed nahi).
- Rule ab: caseExpenses bucket = sab offices KE SIWA FIXED_COMMISSION flag=true; officeExpenses bucket = sirf SALARY + FIXED_COMMISSION flag=false; PROFIT_SHARE ke OE kabhi nahi (members bear). LEGACY summary/days formulas untouched.
- UI: ProfitBreakdown.companyExpenses + "Company expenses" deduction line (types.ts).
- Verify: tsc 0, lint 0, build exit 0 (real DB). No DB change.

## WAVE 21.2 — Share-office profit formula + total profit correction (commit: pending)
- Owner report: share office ka profit aur total profit abhi b galat.
- Deep tehqeeq (live DB audit): W21.1 ne PROFIT_SHARE office expenses POORAY skip kar diye the — galat. Members sirf apne % hissa (EXPENSE debits) bear karte hain; ADMIN ka apna hissa (OE − member debits) admin ka cost hai. Live verify: Haroon office OE=150,017, member debits=75,008.50 (50%) → admin burden 75,008.50.
- FINAL formula (ledger-truth, type-independent): admin-borne expense = expense table total − member-tagged EXPENSE debits (remarks: `Office expense share [` / `Commission expense share [` / `Commission expense [`). Buckets per office = max(raw − memberShares, 0). User-side formulas (finance/users, profit-share pool, commission) phir bhi UNTOUCHED.
- Live-data simulation (script = route logic, all-time): Haroon NET=529,396.50 (cash cross-check: 1,235,060 − 26,250 − 150,017 − 520,000 payouts − 9,396.50 member dues = 529,396.50 EXACT match), AW-Knj NET=161,000, TOTAL=690,396.50.
- Verify: tsc 0, lint 0, build exit 0 (direct 5432 — pooler 6543 pe stale prepared statements 42P05 de rahe the, transient).

## WAVE 21.3 — Admin panel UI figures aligned with corrected formula (commit: pending)
- Owner report: chat calculation theek thi magar admin panel ki office calculations/hisab galat dikh raha tha.
- Cause: UI raw totals dikha raha tha — KPI "Total expenses" = caseExpenses + officeExpensesTotal (member-borne hissa bhi shamil → zyada); office card "Expenses" = sirf raw office general expenses (case expenses missing, member-borne hissa shamil).
- Fix (UI only, backend W21.2 ledger-truth formula untouched): KPI Total expenses = profit.caseExpenses + profit.officeExpenses + profit.companyExpenses (admin-borne); office card "Expenses (admin)" = o.profit.caseExpenses + o.profit.officeExpenses (fallback raw). KpiStrip hint updated.
- Verify: tsc 0, lint 0, build exit 0.

## WAVE 21.4 — Profit breakdown modal de-clutter + semantics fix (commit: pending)
- Owner report (screenshot): breakdown confusing/uljha hua — gross profit shares 722,635 + alag "Adjustments −(−118,230)" double-negative line; 7 zero lines clutter.
- Tehqeeq: ADJUSTMENT entries SIRF finalizeProfitShare ke share re-calc deltas hain (grep se confirm — koi aur creator nahi). Is liye ADJUSTMENT ab profitShares bucket mein fold → "Profit shares (net)" = 604,405. Net unchanged (529,396.50) — presentation fix, formula W21.2 ledger-truth wahi.
- profitJson +caseExpensesMemberShare/officeExpensesMemberShare (transparency only, deductions mein nahi); modal: zero lines hide, expense lines ke neeche "Total X — members ne apne shares se Y diye" grey subtext, negative values "+ Rs" emerald mein (double-negative khatam), "adjustments" line removed, footer note: deductions sirf admin-borne.
- Verify: tsc 0, lint 0, build exit 0.

## WAVE 22 — Salary set, dept rates panel, dept user finance, dual-perm bridge (commit: pending)
2 parallel agents (A backend, B frontend) + 2 orchestrator integration fixes:
- F22.1: BookingOfficeMember.monthlySalary (Decimal 12,2 default 0) + migration 20261016120000_office_wave22 (live applied). Members POST/PUT accept monthlySalary; setup members editor: SALARY offices par "Monthly salary (Rs)" input + "Rs X / month" display; salaries route selects include it.
- F22.2: setup mein dedicated collapsible "Department commission rates (Printing / Attestation)" panel — tamam dept users (role ya permission based) ke inline commission grids aik jagah. booking-offices GET users[] mein permissions field add + client-side JSON parse (server-only @/lib/auth import se webpack error aaya tha — local parser se fix).
- F22.3: dept user (printing/attestation write, bina ledger:read) ko Finance tab + "Mera account (Department commission)" view: Earned/Wasool/Remaining cards + case-by-case entries + payout history (read-only). summary/entries routes self-scope relaxation (sirf apni row/adminId).
- F22.4: admin direct status change (cases/[id]/status) kabhi dept commission credit nahi karta — grep-verified, documenting comment. Bypassed steps ka commission na user ko na kahin aur.
- F22.5: autoBridgePrintingForDualDept (workflow.ts) — actor ke paas office:printing:write + office:attestation-dept:write DONO hon aur case WAITING_FOR_PRINTING ho to attestation work se pehle auto PRINTED (isPrinted/printedAt) + PRINTING commission actor ko, phir ATTESTATION_COMPLETE + ATTESTATION commission. 3 call sites (files POST, attestations PATCH — ab atomic tx mein, complete-all POST). Idempotent remarks-tag credits; single-perm behavior unchanged.
- F22.6: case detail payload +deptCommissions[] (ledger DEPT_COMMISSION rows, admin name ke saath) — shared DeptCommissionsAttached component CasePaymentsTab + CaseHistoryTab (expenses block ke neeche) mein read-only "attached" rows. REAL CaseExpense rows nahi — pool/member formulas unaffected, admin profit double-count nahi.
- Verify: tsc 0 (whole tree), lint 0, build exit 0, migration live applied.

## WAVE 23 — Queue/labels/files investigation + fixes (commit: pending)
Investigation-first (live DB audit):
1. Printing queue PRINTED cases dikhati thi (attestation phase ke cases bhi) — deptQueueWhere("printing") ab SIRF WAITING_FOR_PRINTING. (nav-counts pehle se consistent.)
2. Word download "corrupt" + filename change — ROOT CAUSE same: files GET downloadUrl filename = title (title mein extension nahi → extensionless file Word/PDF "corrupt" kahti thi) ya timestamp-prefixed key basename. Fix: filename hamesha ORIGINAL (key basename minus Date.now()_ prefix), title kabhi filename nahi. originalFilenameFromKey() helper r2.ts mein.
3. AF-2026-000016: status WAITING_FOR_PRINTING magar isPrinted=true (stale flag) → DeptQueue chip "Printed" dikhata tha. Fix: chip ab STATUS se decide hota hai (sirf tab Printed jab status aage barh chuka ho) + live data fix (isPrinted=false, printedAt=null — 1 row, verified 0 remaining).
4. Filing files "2 bars" — DATA bug NAHI: live audit se pata chala filing dept ne hi har document 2 formats (image + pdf) mein upload kiya (maslan 89810_-_1080.jpeg + .pdf, alag timestamps) — rows duplicate nahi, alag files hen. Koi code change nahi.
- Verify: tsc 0, lint 0, build exit 0. No schema change.

## WAVE 24 (2026-10-20) — filing files visibility + detail page dedup + blink fix + Mofa Saudi date bug

- **Investigation-first**: live DB audit ne dikhaya ke tamam CategorySetStep rows `MOFA_SAUDI`
  key use karti hain jabke date-engine sirf `MOFA_SAUD` check karta tha — Mofa Saudi date
  kabhi generate hi nahi hoti thi (3 cases affected). Engine dono keys accept karta hai ab.
  3 cases ki dates engine se regenerate (existing progress preserved).
- **Filing files**: CaseFilesTab ke PRINTING section se embedded filing block remove
  (duplicate display); files GET dept workers (printing/attestation) ko FILING files
  read-only deta hai; DeptCaseView mein read-only Filing section ("sirf dekhne ke liye").
- **Dedup**: CaseHeaderStrip component delete — Roll/Reg/Online-Verification # chips
  CaseCommandBar mein merge; CaseOverviewTab ka cast hata kar proper CaseDetail field.
- **Blink**: CaseAttestationsTab SetPanel object-dep (`detail.category`) → primitive deps;
  15s live-refresh par skeleton flash band.
- **Labels**: "Done —" default hata diya; "Completed at" sirf completedDate hone par;
  date inputs Scheduled/Completed at. DeptCaseView bhi "Completed at".
- Verify: tsc 0, lint 0, build exit 0 (real DB). No migration (code + data fix only).

## WAVE 25 (2026-10-20) — dept queue mein name/roll/reg + dept remarks fix

- **Queue identity**: serializeFilingCase (slim dept-queue payload) +clientName;
  DeptQueue identityBlock mein client naam (tamam depts), printing/attestation
  work cells mein Roll/Reg lines.
- **Remarks (root cause)**: live printing/attestation dept user "attestation" ROLE
  par hai jo remarks ke teeno maps (client allowedTargetsFor, server
  allowedRemarkTargets, roleToRemarkTarget) mein missing tha — composer kabhi render
  nahi hota tha, POST 403 deta, dept remarks visibility bhi null target ki wajah se
  zero. Teeno fix + ROLE_PRESETS.attestation +remarks:write + ATTESTATION notifications
  dono roles ko. Permission live DB mein pehle se maujood thi (verified) — code fix
  kaafi tha, koi data change nahi.
- Verify: tsc 0, lint 0, build exit 0 (real DB). No migration.

## WAVE 26 (2026-10-24) — printing/attestation proof upload fix (multi-file, video, direct R2) (commit: pending)

- **Owner report**: office work mein printing/attestation ke baad proof (pdf / kai
  images / video) upload karne par page "corrupt" ho jata tha; kai proofs add hon
  aur file upload ke baad kharab na ho.
- **Root cause (investigation-first)**:
  1. Har file multipart ban kar Vercel function se guzarti thi — Vercel function ki
     request body limit **4.5 MB** hai. Video / scanned PDF / phone photos wahin
     reject hoti thin; browser ko aksar connection reset milta, `fetch` throw karta
     aur `busy` kabhi reset nahi hota → upload button hamesha spinner par atka
     ("page corrupt"). Live DB: aaj tak PRINTING/ATTESTATION ki ek bhi image/video
     save nahi hui (sirf choti PDFs); kai cases WAITING_FOR_PRINTING par 0 printing
     files ke saath; AF-2026-000025 FINAL 52s ke farq se 2 dafa (retry).
  2. Upload input single-file tha — kai proofs ke liye har dafa poora cycle.
  3. Files list ke signed URLs 15 min mein expire — tab khula rahe to file
     blank/"kharab" dikhti. Video/HEIC jo browser play na kar sake → blank player.
  4. Extra: AWS SDK v3 (>=3.729) presigned PUT URL mein khali body ka
     `x-amz-checksum-crc32` daal deta — R2 asal file reject karta (direct upload
     ke liye `requestChecksumCalculation: "WHEN_REQUIRED"` wala alag presign client).
- **Fix**:
  - `r2.ts`: `planDepartmentUpload` (shared validation/key/content-type; random
    suffix taake multi-upload keys na takrayen; video mime map), presign PUT
    (`content-type` signed), `headOfficeFile`, best-effort `ensureOfficeBucketCors`
    (sirf same-site origin MERGE; token ke paas permission na ho to false),
    `originalFilenameFromKey` naye + purane dono key formats.
  - `lib/office/case-files.ts` (new): `caseFileVisibility` (GET list ka purana
    rule move) + `registerCaseFiles` (N rows + workflow transition EK transaction
    mein, ek dafa).
  - API: `POST /files/upload-url` (signed PUT URLs, no DB write); `POST /files`
    ab JSON `{ uploads: [{ key, title? }] }` (prefix + R2 HEAD + size verify) YA
    multipart (kai `file`); `GET /files/[fileId]` (?download=1) stable link →
    taaza signed URL redirect (10 min private cache). GET list url/downloadUrl
    ab yahi stable links + `fileName`.
  - Client: `lib/office/upload-files.ts` (direct R2 XHR + progress, parallel 3,
    CORS/network fail par ≤4 MB files server raaste se, kabhi throw nahi) +
    `FileUploadBox` (multi-select, "aur files add karein", drag-drop, per-file
    progress, fail files retry ke liye list mein, busy hamesha `finally` mein
    release, beforeunload warning). CaseFilesTab, DeptCaseView (FINAL ab alag
    prominent box), DeptQueue filing modal is par. CaseFileViewer: word/unknown
    → download card, image/video load error → saaf paigham + Download.
- **Infra (owner action, ek dafa)**: R2 bucket CORS rule (README "Office Module"
  section mein JSON). App pehli upload par khud add karne ki koshish karta hai.
- **Verify**: tsc 0, lint 0, build exit 0. R2 helpers 40/40 (local S3 mock: 6 MB
  pdf / 5 MB jpg / 30 MB mp4 byte-identical, content-type, download filename,
  CORS merge). `registerCaseFiles` live DB par ROLLBACK-only transactions mein
  13/13 (3 proofs → PRINTED ek dafa, numbered titles; kuch persist nahi hua —
  verified). API smoke (dev server + S3 mock): validations/redirects sab sahi,
  koi DB write nahi. Headless Chrome E2E 26/26 (registration POST intercepted):
  3 files direct upload + 1 registration; storage blocked → 1 MB file fallback,
  20/5 MB par CORS error, button atka nahi; network reset → error toast, button
  free.
- **Next step**: deploy ke baad production par ek printing case mein 2 images + 1
  video upload kar ke dekhein. Agar ">4 MB ... CORS setting zaroori hai" error
  aaye to README wala CORS rule Cloudflare dashboard mein add karein.

## WAVE 27 (2026-10-24) — printing queue mein inline proof upload (commit: pending)

- **Owner report**: printing queue mein kisi case ke saamne "Printed proof upload
  karein" button detail page par le jata tha — proof wahin upload hona chahiye.
- **Fix (UI only, `DeptQueue.tsx`)**: printing row ka action ab button hai jo
  filing wala inline modal kholta hai (modal ab 3 qisam: filing / sticker /
  printing — `UPLOAD_MODAL` config). Printing modal: department PRINTING,
  images / pdf / video, kai files ek sath (W26 `FileUploadBox`, direct R2), case #
  + client naam + Roll/Reg header. Upload ke baad row foran "Proof upload ho
  gaya ✓" + "Aur proof add karein" (local state); live refresh ke baad row queue
  se hat jati hai kyun ke case PRINTED ho jata hai (§W23 queue rule). Row par
  click (button ke bahar) pehle ki tarah detail page kholta hai. Attestation /
  courier queue buttons unchanged (detail page).
- **Verify**: tsc 0, lint 0. Headless Chrome (desktop + mobile, registration POST
  intercepted, koi DB write nahi) 26/26: button navigate nahi karta, modal mein
  2 files (jpg + mp4) → ek PRINTING registration, modal band, toast, row done.
- **Next step**: deploy ke baad printing user se ek case par proof upload karwa
  kar dekhein ke row queue se hat jaye aur case attestation queue mein aa jaye.

## WAVE 28 (2026-10-24) — speed: Singapore region, Prisma pg adapter + joins, fazool calls khatam (commit: pending)

- **Owner report**: data dikhne / upload mein der; shak tha ke DB "India" region ki
  wajah se hai.
- **Tehqeeq (measured)**: DB asal mein Singapore (ap-southeast-1) hai. Live
  `x-vercel-id` = `bom1::iad1` — functions **Washington (iad1)** mein chal rahe
  the (code ka `preferredRegion` Hobby par apply nahi hota). Prisma engine
  `pgbouncer=true` mode har query ko BEGIN + DEALLOCATE ALL + query + COMMIT
  bana deta tha (pg_stat_statements: ~3.7 lakh har ek) — pooler par seedha `pg`
  137 ms vs Prisma 622–684 ms per query. DB khud tez: avg ~1 ms/query, 16 MB.
  Production: ek-query wali API 1.6–2.1 s, baghair DB 0.5 s.
- **Infra-in-code**: `vercel.json` `"regions": ["sin1"]` (Hobby = 1 region).
  `src/lib/prisma.ts` → `@prisma/adapter-pg` (pooler 6543, engine-only URL
  flags strip, TLS, pool max 10). `schema.prisma` previewFeatures
  `relationJoins` (include wali queries ek SQL mein). `bot-learning.ts`
  information_schema query `::text` (adapter `name` type deserialize nahi
  karta — warna bot training tootti).
- **Fazool calls khatam**: VisitorTracker `/office` par band (har tab har 5s DB
  write — live DB ki #1 query), settings context se (alag /api/settings nahi),
  load par 1 ping (pehle 2), heartbeat 15s. NotificationBell khud poll nahi
  karta — badge nav-counts se (OfficeNav/AdminNav ek hi hook, 20s), list sirf
  dropdown khulne par. AdminProfitStrip "All time" par finance page ki report
  (same URL 2 dafa jata tha). officeFetch: same-time identical GETs ek network
  call share (in-flight dedup) + network error par throw nahi. Bot page
  conversations 2 dafa → 1. Bot config: cached loaders + CDN `s-maxage=60`, har
  navigation par refetch nahi. Course page on-demand ISR (`●`; pehle har
  request dynamic, `no-store`). `/office/ledger` server redirect. Media
  redirect cache 5 → 45 min.
- **Verify**: tsc 0, lint 0, build exit 0. 60 GET APIs ke jawab purane engine
  setup vs naye adapter+joins setup mein **60/60 identical** (signed URL params
  normalize). Local (Pakistan→Singapore) 60 APIs sequential: 103.0 s → 21.6 s
  (case detail 4977 → 378 ms, cases list ~3.8 s → ~0.4 s). Page audit: office
  pages par API calls ~aadhi, tracking POST 0, duplicates 0, page errors 0.
  Adapter ke saath write transactions (registerCaseFiles, case number upsert)
  rollback-only tests pass, kuch persist nahi. Bell browser test pass. Tamam
  tests read-only harness (writes blocked) — live data par koi asar nahi.
- **Next step**: deploy ke baad live `x-vercel-id` mein `::sin1::` confirm karein
  aur case page / finance page ka waqt dobara naapein.

## WAVE 29 (2026-10-25) — payment requests list mein student details + pehle ka baqi (commit: pending)

- **Owner request**: admin ki payment requests list (/office/payments) mein har
  payment ke saath Roll / Registration number, student ka naam, agreed amount
  aur "is payment se pehle" remaining.
- **API** (`GET /api/office/payments`): case select +rollNumber,
  registrationNumber; har item `balance { receivedBefore, remainingBefore,
  remainingAfter, extraAfter }`. Formula BR1.4 (sirf RECEIVED, remaining =
  max(agreed − received, 0)). "Pehle" = (paymentDate, createdAt, id) order;
  non-RECEIVED payment ke liye case ki tamam RECEIVED payments pehle ginti
  hoti hain (yani abhi ka baqi). Page ke cases ki RECEIVED payments admin names
  ke saath EK parallel batch mein (koi N+1 nahi).
- **UI** (`office/payments/page.tsx`): bold student naam, "Roll No | Reg No",
  "Agreed" chip + amber "Is payment se pehle baqi" chip; PENDING/RECEIVED par
  chhoti line "Is payment ke baad baqi" ya "X extra ho jayenge".
- **Verify**: tsc 0, lint 0, build exit 0. Read-only harness: API ke balances
  ek alag seedhi SQL se 62/62 match (PENDING 2, all 31, RECEIVED 29); desktop +
  mobile render, page errors 0.

## WAVE 30 (2026-10-25) — dept commissions (printing/attestation/courier) + auto courier stage (migration live applied)

- **Owner report**: printing / attestation / courier ki commission ka option na
  setup mein dikhta tha na admin user mein; har user ka alag commission, set na ho
  to 0, rate badle to sirf naye cases; attestation mein har set ka alag rate.
  Printing + attestation + courier wala user printed proof ke baad attestation
  proof ke baghair "attestation complete — final payment pending" kar sake; baqi 0
  ho to auto "waiting for courier address", address ho to "waiting for courier
  slip", courier slip par DELIVERED.
- **Root cause (live DB)**: dept user "rwp prnt att courier" (role attestation,
  perms printing + attestation-dept + courier) kisi booking office se jura NAHI —
  setup panel sirf `office.users` dikhata tha; SubAdminPanel mein option hi nahi
  tha. 0 rules, 0 credits. Courier commission maujood hi nahi tha. Fully-paid
  case attestation complete ho kar "final payment pending" par atak jata tha
  (payment ke baad hi WAITING_FOR_COURIER hota tha, address check nahi).
- **DB**: migration `20261025120000_office_wave30` — DepartmentCommissionRule
  +courierAmount DECIMAL(12,2) default 0. **Live applied** (`prisma migrate
  deploy`, verified column). Naya status `WAITING_FOR_COURIER_ADDRESS` (TEXT,
  koi SQL nahi); WAITING_FOR_COURIER label → "Waiting for courier slip".
- **Server**: dept-commission.ts kind COURIER + shared parser/permission
  helpers; rules API courierAmount; naya GET `/dept-commissions/users` (tamam
  dept users, office ho ya na ho); summary har dept user (0 bhi) + courier
  self-view; entries courier self-view. workflow.ts: status order renumber,
  `evaluateCaseCompletion(..., { allowWithoutFinal })`,
  `canCompleteAttestationWithoutFinal` (printing + attestation-dept, super admin
  nahi, ≥1 PRINTING file), `advanceCourierStage` (forward-only). Call sites:
  files POST (attestation completion → courier stage; COURIER slip dono courier
  stages se DELIVERED + COURIER credit), complete-all (skip-FINAL + dept
  cross-office access + `completed` flag), attestation step PATCH, admin status
  route, payments create/verify, remaining accept, case PATCH (agreed), discount
  accept, address add. `notifyCourierStage` (slip stage → courier PERMISSION
  users; address stage → case creator + admins).
- **UI**: DeptCommissionGrid courier column + per-user kinds columns; setup panel
  API-driven list (kind chips, "Commission set nahi (0)", office ke baghair
  users); SubAdminPanel "Commission" button + inline grid; finance drawer / Mera
  account / case attached list COURIER chip; Finance tab + Mera account courier
  users ke liye. CaseStatusHeader hints + dual-dept "Attestation complete
  karein" button; DeptCaseView same button; Files tab FINAL box "optional" dual
  user ke liye; complete-all toast `completed` ke hisaab se.
- **Verify**: tsc 0, lint 0, build exit 0. Live DB rollback-only integration
  (app prisma → outer tx proxy) 23/23: no rule → 0; rule 100 credit +
  idempotent; rate 999 sirf naye case par, purana 100 hi; set-level attestation
  300; skip-FINAL rules (dual yes, printing-only no, admin no); remaining > 0 →
  no move; 0 + no address → ADDRESS; address → SLIP; slip → DELIVERED (+ address
  stage se bhi); COURIER 50; forward-only; rollback ke baad 0 entries/rules,
  status same. API + UI (read-only harness, admin + dual-dept tokens): users /
  summary / rules API, setup panel, admin users Commission grid, status labels,
  dual user ka complete button + optional FINAL + Mera account — sab pass.
- **Next step**: admin setup / Admins page se "rwp prnt att courier" ke rates set
  karein (category + set ke hisaab se); agla printing / attestation / courier
  event Finance → Department commissions mein credit dikhaye ga.

## WAVE 30.1 (2026-10-25) — setup panel "koi dept user nahi" ki asal wajah

- **Owner report**: setup mein "Abhi koi printing/attestation department user
  nahi" — jab ke user ke paas printing / attestation / courier permissions hain.
- **Wajah**: ye W30 se PEHLE wale code ka text tha — W30 commit (fe0de01) GitHub
  credential expire hone ki wajah se push nahi hua tha (production par
  `/api/office/dept-commissions/users` 404). Live DB check: "rwp prnt att
  courier" (role attestation, office nahi) → kinds PRINTING, ATTESTATION,
  COURIER — naya panel isay dikhata hai. Push ab ho gaya.
- **Fix**: panel load fail ho to "koi user nahi" ke bajaye asal error +
  "Dobara koshish karein" (gumrah-kun empty state khatam).

## WAVE 31 (2026-10-26) — dept commission ka seedha form (printing / attestation / courier alag) (migration live applied)

- **Owner report**: row + dropdown wala grid confusing aur mehnat talab — har
  case category ki printing commission alag, attestation commission alag (har
  Set of Attestations ki), courier ka alag commission.
- **DB**: migration `20261026120000_office_wave31` — `DepartmentCommissionSetting`
  (adminId unique, courierAmount). **Live applied**. Printing / attestation
  pehle ki tarah `DepartmentCommissionRule` mein (category row = printing + bina
  set wali attestation; set row = attestation).
- **Engine** (`deptCommissionAmount`): kind-wise lookup — PRINTING sirf category
  row (set row ab printing ko chhupa nahi sakta), ATTESTATION set row → warna
  category row, COURIER user setting → warna purana W30 category row
  courierAmount. Kuch nahi → 0.
- **Lib** `dept-commission-settings.ts`: `loadDeptCommissionForm` (tamam
  categories + 30 sets + courier, inactive sirf jab raqam ho) /
  `saveDeptCommissionForm` (replace; sirf non-zero rows store; validation).
- **API** `/dept-commissions/rules`: GET `{ form }`, PUT `{ printing,
  attestation, courierAmount }` (super admin). users API `configured` flag.
- **UI** `DeptCommissionGridEditor`: teen sections (Printing — har category ek
  input; Attestation — category ke neeche har set ek input, bina-set category
  ki ek input; Courier — ek input), "Sab par ___ Lagayein" helper, koi dropdown
  / Add row nahi, set ke poore naam (prefix hata kar, wrap). Setup + Admins page
  dono yahi form; naya dept user banate hi form khul jata hai (draft grid hataya).
- **Verify**: tsc 0, lint 0, build exit 0. Live DB rollback-only 17/17 (form
  load 9 categories / 30 sets, save + load, printing 150 set row ke bawajood,
  set 400, bina-set 120, courier 60, set bina raqam 0, rate clear → 0 aage,
  purana credit same, negative reject, rollback ke baad kuch nahi) + W30
  regression 23/23. UI (read-only, save intercept) 10/10: 3 sections, 9
  printing inputs, 30 sets, "Sab par" fill, payload sahi, error toast, no
  errors.

## WAVE 32 (2026-10-27) — Remarks tab, wajah ke saath attestation complete, bina-set auto flow + dates (migration live applied)

- **Owner request**: (1) har user ke navbar mein Remarks tab — us ke liye
  bheje gaye remarks, "Done" tak rahen; har item mein student naam, Roll, Reg,
  Online Verification #. (2) printing / attestation / courier dept printed
  proof ke baad attestation complete kar sake — wajah lazmi. (3) Set na ho to
  printed proof ke saath khud attestation complete → baqi 0 → address / slip
  stage. (4) Set na ho aur attestation chuni jaye to date = chunne ki tareekh
  ke baad ka working day (AI).
- **DB**: migration `20261027120000_office_wave32` — `CaseRemarkDone`
  (remarkId × adminId unique). **Live applied**.
- **Remarks**: `lib/office/remark-inbox.ts` (targets = role + har dept write
  permission; BOOKING caseScope; apne remarks nahi; Done wale nahi). GET
  `/api/office/remarks`, POST `/api/office/remarks/done` ({remarkIds} ya
  {all}; seenAt bhi; audit). nav-counts `remarks`. Page `/office/remarks`;
  OfficeNav + AdminNav "Remarks" tab + bubble. Pehle combined user (role
  attestation) ko PRINTING/COURIER remarks dikhte hi nahi the — ab dikhte hain.
- **Wajah wala complete**: `canCompleteAttestationWithReason` (printing /
  attestation-dept / courier, super admin nahi, ≥1 PRINTING file) — W30 ka
  dual-only skip-FINAL hata diya; files upload / step PATCH ab hamesha FINAL
  maangte hain. complete-all: normal (attestation writer + FINAL) ya reason
  path (reason ≥5 huroof, `allowWithoutFinal` + `allowNoAttestations`), dept
  cross-office access, wajah → audit + ADMIN remark + notification.
  `CompleteAttestationButton` (wajah modal) — status header (har dept user),
  DeptCaseView (case details mein, har dept), Files tab (FINAL na ho to wajah
  lazmi).
- **Bina set**: registerCaseFiles printing branch — `setId` null + koi pending
  attestation nahi → ATTESTATION_COMPLETE (isPrinted) → advanceCourierStage;
  `printedNow` flag se printing commission. Alag se chuni attestations wala
  bina-set case normal flow.
- **Dates**: `scheduleNoSetAttestationDates` (date-engine, AI-first
  `firstWorkingDayAfterOffset(selectedOn, 1)`), attestation add + case create
  ke after() mein; set cases untouched; DONE steps nahi badalte.
- **Verify**: tsc 0, lint 0, build exit 0. Live-DB rollback-only W32 test sab
  pass (targets, inbox +/−, seen ≠ done, per-user done, booking scope, reason
  rules, no-steps completion, bina-set auto-complete → ATTESTATION_COMPLETE /
  address stage, pending attestations → PRINTED, date 2026-10-28 > selection
  aur weekday, set case untouched); W30 23/23 + W31 17/17 regression (owner ke
  live 24 rules rollback ke baad same). UI (read-only, POST intercept) 12/12:
  dept + admin Remarks tab, Done payload, wajah modal disabled/enabled +
  reason payload, no page errors.

## WAVE 33 (2026-10-27) — navbar side scroll fix (admin + office)

- **Owner request**: admin navbar ka side scroll poora kaam nahi karta, kuch
  options nazar hi nahi aate.
- **Wajah**: AdminNav aur OfficeNav mein links ki patti `md:justify-center`
  thi, ek `overflow-x-auto` nav ke andar jis ka scrollbar bhi hidden tha. Jab
  links jagah se zyada hon to patti dono taraf bahar nikalti thi — baayen wala
  hissa scroll se kabhi nahi pohnchta (pehla option kat jata) aur aakhir ke
  options (Finance / Setup) dhoondna mushkil.
- **Fix**: naya `src/components/ui/ScrollableNavStrip.tsx` — `mx-auto w-max`
  safe centering (jagah ho to beech mein, na ho to baayen se shuru + poora
  scroll), jis taraf aur options hon wahan ‹ › button + fade, mouse wheel
  (upar/neeche) se side scroll, khula hua tab (`aria-current="page"`) sirf
  tab badalne par khud nazar mein aata hai (badge refresh par scroll nahi
  kheenchta), `py-1.5` taake count bubbles clip na hon. AdminNav + OfficeNav
  dono isi par; active links par `aria-current`.
- **Verify**: tsc 0, lint 0, build exit 0. Browser (read-only) — admin
  1366 / 1024 / 390 px: 11 ke 11 options scroll se poore nazar, › / ‹ buttons,
  wheel scroll; dept user 1366 / 1920 px: sab fit, koi arrow nahi; page
  errors 0.

## WAVE 34 (2026-10-27) — case detail par origin tab (wapsi + navbar)

- **Owner request**: Printing / Attestation tab se case detail khol kar action
  karne ke baad user Cases par pohanch jata tha; jis tab se case khola wahi
  wapas aaye, aur detail page khulte waqt bhi navbar mein wahi tab rahe.
- **Wajah**: detail page `/office/cases/[id]` ko pata hi nahi tha ke kahan se
  khula — back arrow hamesha `/office/cases` ("All cases"), delete redirect
  bhi wahi, aur OfficeNav ka dept tab sirf `/office/cases?dept=` par active
  hota tha (detail par "Cases" highlight).
- **Fix**: `src/lib/office/case-nav.ts` — `from` query (sirf `/office...`
  relative path, detail loop / external reject): `caseDetailHref(id, from)`,
  `officeNavLocation()` (navbar ke liye origin path), `originDept()`,
  `deptWorkFinished()` (deptQueueWhere ke pending statuses se bahar),
  `originLabel()`. Links: cases list (tab + filters + page), DeptQueue,
  Remarks, Payments, Finance (UserDrawer / PaymentsReceived /
  OfficeLedgerDetail / DeptDetailsDrawer). Detail page `searchParams.from` →
  CaseCommandBar / DeptCaseView / FilingCaseView back arrow + delete
  redirect. OfficeNav + AdminNav (Suspense ke andar useSearchParams) origin
  tab active; AdminNav detail par "Cases" active.
- **Khud wapsi**: department queue se khula case + user ka apna action
  (office:changed, 60s ke andar) + status us queue ke pending statuses se bahar
  (printing: WAITING_FOR_PRINTING; attestation: PRINTED/ATTESTATION; courier:
  WAITING_FOR_COURIER; filing: WAITING_FOR_FILE) → `ReturnToOriginBanner`
  ("Kaam mukammal — 4 second mein wapas … par", "Yahin rahein" / "Abhi
  jayen"). Live refresh se doosre ka badla status khud wapas nahi bhejta.
- **Verify**: tsc 0, lint 0, build exit 0. case-nav unit 34/34. Browser
  (read-only, POST intercept + fake status) 21/21: attestation queue → detail
  (from, nav "Attestation", back), fake complete → banner → khud attestation
  queue; "Yahin rahein" ruk jata; printing → nav "Printing", bina action koi
  navigation nahi, back → printing queue; remarks → nav "Remarks", back
  /office/remarks; admin → AdminNav "Cases", back printing queue; bina from →
  /office/cases; page errors 0.

## WAVE 35 (2026-10-28) — Cases queues + counts, super admin read/unread (migration live applied)

- **Owner request**: super admin ko pata nahi chalta kis queue mein kitne cases
  hain; har queue ke upar count ho. Final payment pending, waiting for address,
  waiting for delivery, delivered aur us ke baad ke statuses ki queues bhi hon.
  Navbar Cases tab par unread cases ka count; har case par Read, upar Read all;
  case doosri queue mein jaye to phir unread. Queue count = queue ke TAMAM cases.
- **DB**: migration `20261028120000_office_wave35` — `CaseRead` (caseId ×
  adminId unique, `status` snapshot, readAt). **Live applied** (`prisma migrate
  deploy`, code push se pehle).
- **Lib**: `lib/office/case-read.ts` (tracksCaseReads = role admin;
  unreadCaseCount raw SQL NOT EXISTS status match; unreadCaseIds; markCasesRead
  unnest upsert + JOIN Case; markAllCasesRead). `lib/office/case-queues.ts`
  (DEPT_QUEUE_PERMISSIONS yahan move; caseQueueCounts = status groupBy +
  dept counts parallel). `permissions.ts` CLOSED_CASE_STATUSES (route ka "open"
  bhi isi se).
- **API**: GET `/api/office/cases` ab `counts` + `unread` + har row `unread`
  (super admin) — alag request nahi. POST `/api/office/case-reads`
  ({items:[{id,status}]} ≤200 ya {all:true}; sirf super admin; audit
  `case.read`). nav-counts: admin ka `cases` = unread (pehle unseen ADMIN
  remarks + set-missing; remarks ab Remarks tab par).
- **UI** (cases page): "All cases" + dept chips par count; status queue chips
  (Open + 14 statuses, workflow order, count pill; mobile side scroll, desktop
  wrap) — status <select> hata diya (chips wahi kaam). Dept chip status filter
  saaf karta hai aur status chip dept. Super admin: "Read all (N)", table mein
  Read column, mobile card par Read, unread row tint + dot; DeptQueue ko
  `readControl` prop.
- **Verify**: tsc 0, lint 0, build exit 0. Live-DB rollback-only test 27/27
  (migration tx ke andar + idempotent, unread/read/queue change/stale status/
  read all/per-user, queue counts admin/office filter/dept/booking scope;
  rollback ke baad table nahi). Phir migration live. Browser (read-only, POST
  fake) 33/33: chips + counts (jor = total 26), navbar bubble = unread 26,
  Read payload + row update, Read all, queue filter totals, dept chip, mobile,
  dept user ko Read controls nahi.

## WAVE 36 (2026-10-28) — dept worker ko raqam nahi + case page ek hi page

- **Owner request**: printing / attestation / courier user ko kisi case ki
  agreed aur remaining amount (poora section) nazar na aaye, sirf status;
  case page par Payments tab nahi; History/Finance ki ghair-zaroori cheezein
  nahi; is user ke liye tabs ki bajaye ek hi page par sections.
- **Pehchaan**: `permissions.ts` isDeptWorkerAccess(role, permissions) —
  dept work permission (printing / attestation-dept / courier /
  attestation:write) ho aur money permission (cases:write, payments,
  ledger, finance, expenses) na ho; admin / cashier / booking_office /
  filing kabhi nahi. `case-access.ts` isDeptWorker(session). Live user
  "rwp prnt att courier" (role attestation) is mein aata hai.
- **API**: `case-detail.ts` stripCaseMoney (money fields neutral: 0 / null /
  [] / zero totals) — loadCaseDetail dept worker branch (`deptWorker: true`,
  bookingOffice.type null, deptCommissions sirf apni — rows mein adminId,
  contacts/addresses sirf courier). Cases list rows bhi strip. payments GET,
  cases/[id]/discount-requests GET, bonus-requests GET → 403
  (DEPT_WORKER_MONEY_DENIED, guard.ts).
- **UI**: cases list Money column / mobile money line nahi. Detail page:
  `DeptWorkerCaseSections` (Overview variant "dept" = sirf Client info +
  courier ke liye contacts/addresses, Attestations, Files, Remarks,
  DeptCommissionsAttached variant "own"); warning strip links section tak
  scroll. CommandBar office type label sirf jab type ho.
- **Verify**: tsc 0, lint 0, build exit 0. Read-only payload test 27/27
  (rule cases, admin asal raqam, dept 0/khali/apni commission, JSON mein
  asal agreed raqam nahi, printing-only ko contacts nahi). Browser 20/20:
  dept API list/detail 0, payments + discount 403, list mein Money / Rs
  nahi, detail tablist nahi, sections ek page par, Payments/History nahi,
  admin ke tabs + Money summary pehle jaise.

## WAVE 37 (2026-10-26) — dept account par file upload error (R2 CORS fallback + tashkhees)

- **Owner report**: printing / attestation / courier account par file upload
  karne par error phir aa raha hai (pehle bhi tha).
- **Tehqeeq (read-only)**: W36 deploy (2026-10-25 11:00Z) ke baad bhi is user
  ki PRINTING PDF aaj 08:44Z save hui — W36 ne upload nahi toda. W26 ke baad
  live par is user ki SIRF choti PDFs save hui hain; ek bhi image / video /
  attestation file nahi (25 Oct ko 3 cases wajah ke saath complete). Code path
  (presign / register / afterUpload) mein dept user ke liye koi rukawat nahi.
  README ke mutabiq R2 token "object read/write" hai → app bucket CORS khud
  nahi laga sakta; CORS rule na ho to browser ka direct PUT nahi chalta aur
  sirf ≤4 MB files server raaste se jati hain — bari PDF / phone photo / video
  fail ("CORS setting zaroori hai") = W26 se pehle wala masla. Browser ka asal
  error kahin record nahi hota tha (sirf toast). Local `.env` mein R2 keys khali
  — live bucket CORS seedha check nahi ho saka.
- **Fix** (`lib/office/upload-files.ts`): (1) direct PUT ka R2 4xx/5xx bhi ab
  server raasta try karta hai (pehle seedha error); (2) server raaste par 4 MB
  se bari photo (jpeg/png/webp) browser mein JPEG (max 3000 px, q 0.86/0.72)
  ban kar limit ke andar; (3) bari PDF / video par saaf paigham (CORS rule
  admin lagaye); (4) har masle ki report `POST /api/office/upload-reports` →
  OfficeAuditLog `case.file.upload.failed` / `case.file.upload.fallback`
  (stage presign / put / register / server / too-big / network, HTTP status,
  size/type, corsReady, origin, user agent). README note.
- **Owner action (asal hal)**: Cloudflare → R2 → office bucket → Settings →
  CORS policy mein site origin (README JSON) — phir bari PDF / video bhi
  seedha jati hain.
- **Verify**: tsc 0, lint 0, build exit 0. Browser (local, R2 block / 403
  simulate; register + report intercept, koi DB write nahi) 20/20: choti PDF
  CORS ke baghair server raaste (report network+recovered), 6.4 MB photo →
  3.84 MB JPEG server raaste, 6 MB PDF → CORS paigham + report too-big, R2 403
  → server raaste bach gayi, upload-reports 200 / 400 / 401.
- **Next step**: deploy ke baad agla fail upload audit log mein dekh kar asal
  stage tay karein (`case.file.upload.failed`).

## WAVE 38 (2026-10-26) — "Application error" crash: Chrome auto-translate band (admin + office)

- **Owner report**: screenshot — `/office/cases?dept=printing` par "Application
  error: a client-side exception has occurred" (upload ke dauraan; W26 ka
  "page corrupt" bhi yahi lagta hai).
- **Root cause (reproduced)**: root layout `<html lang="ur">` jab ke admin ka
  text Roman Urdu / English (Latin) hai → Chrome page ko Urdu samajh kar
  tarjuma karta hai (owner ke address bar mein translate icon). Google
  Translate har text node ko `<font><font>…</font></font>` se badal deta hai;
  React jab wahi text badalta hai (upload modal mein file chunna, progress,
  live refresh) → `NotFoundError: Failed to execute 'insertBefore' on 'Node'`
  → poora page "Application error". Headless Chrome mein GT jaisa DOM badlaav
  kar ke printing modal mein file chunte hi bilkul yahi crash aaya. Bina
  tarjuma ke saari queues / modal upload / live refresh theek (koi crash nahi).
- **Fix**: `src/app/admin/layout.tsx` + `src/app/office/layout.tsx` (naye
  segment layouts) — metadata `<meta name="google" content="notranslate">`
  (SSR) + `components/NoTranslate` (wrapper `translate="no"` + `notranslate`,
  aur jab tak admin / office page khula ho `<html translate="no">`; public
  page par jaate hi wapas — website par koi asar nahi). `admin/error.tsx` +
  `office/error.tsx` → `components/SegmentError`: khali "Application error"
  ki bajaye "Page mein masla aa gaya" + "Dobara load karein"; naye deploy ka
  ChunkLoadError ho to ek dafa khud reload (30s guard); crash ki tafseel
  `POST /api/office/client-errors` → audit `client.error` (name, message,
  path, translated, user agent).
- **Verify**: tsc 0, lint 0, build exit 0. Browser 11/11: office + admin
  login SSR par notranslate meta + wrapper, public home par nahi, html
  translate=no office par / public par hata; zabardasti tarjuma + modal file
  select → SegmentError (Application error nahi) + report translated=true
  NotFoundError; client-errors 200 / 401. Regression W36 20/20, W33 ALL PASS.
- **Next step**: owner ke Chrome mein is site ke liye "Always translate"
  laga ho to ek dafa page reload (purana tarjuma hat jaye). Aage crash ho to
  audit log `client.error` dekhein.

## WAVE 39 (2026-10-27) — auto "Printed" band; auto-printed cases wapas (data repair)

- **Owner request**: printing date guzarne par case khud printed ho jata hai —
  printed sirf admin status change ya printing proof se ho; jo cases pehle
  auto printed hue un ka status wapas WAITING_FOR_PRINTING.
- **Tehqeeq (read-only)**: app mein date par chalne wala koi auto-print nahi.
  Asal wajah F22.5 `autoBridgePrintingForDualDept`: printing +
  attestation-dept dono permission wala actor (live user "rwp prnt att
  courier", aur admin bhi — hasPermission admin ke liye true) WAITING_FOR_
  PRINTING case par attestation step update (date / DONE), attestation file ya
  complete-all kare to case printed proof ke baghair PRINTED. Live: AF-2026-
  000017, -000018 (PRINTED, 0 printing file, attestation.update by dept user),
  -000023 (bridge se isPrinted, phir admin ne WAITING_FOR_FILE kiya — flag
  baqi). Koi bridge commission nahi bana. Baqi printed cases admin status ya
  printing proof se (theek).
- **Fix**: bridge function + saare istemal hataye (case-files, files route,
  attestations route, complete-all) aur bridge ka PRINTING commission bhi.
  `permissions.ts` PRE_PRINTING_STATUSES; `evaluateCaseCompletion` option
  `allowBeforePrinting` (sirf admin) — printing se pehle completion nahi.
  attestations PATCH: non-admin IN_PROGRESS sirf PRINTED / ATTESTATION case ko
  ATTESTATION banata hai. complete-all: non-admin printing se pehle 400
  ("pehle printing proof upload karein"). CaseFilesTab: printing se pehle dept
  user ko "Saari attestations complete karein" nahi.
- **Data repair (live, deploy ke baad, ek transaction + audit
  `case.status.repair`)**: 000017, 000018 → WAITING_FOR_PRINTING, isPrinted
  false, printedAt null; 000023 → sirf isPrinted false / printedAt null
  (status admin ka WAITING_FOR_FILE hi).
- **Verify**: tsc 0, lint 0, build exit 0. Rollback test 9/9 (bridge export
  nahi, dual user FINAL file → WAITING_FOR_PRINTING / isPrinted false,
  printing se pehle dept completion nahi, printing proof → PRINTED / bina-set
  auto complete, admin allowBeforePrinting complete). W30 23/23. W32: 3 checks
  live data badalne se (000026 / 000029 ab printed) — code regression nahi.
  Browser/HTTP 6/6 (dept complete-all 400, WAITING_FOR_PRINTING par complete
  button nahi, PRINTED par hai).
- **Note**: AF-2026-000031 par 500 ka PRINTING commission hai magar printing
  file 0 (dept user ki "47542.pdf" — case 21 ka roll — baad mein delete; phir
  admin ne PRINTED kiya). Owner ko bataya; chheda nahi.

## WAVE 40 (2026-10-27) — PROFIT_SHARE office profit audit + formula, AF-2026-000031, 10 MB upload

- **Owner request**: office-scoped profit ka formula ghalat lagta hai — us
  office ke purane + naye sab records par: Profit = total received − office
  expense − case expense − department expense − other expense; ye profit admin
  + tamam users ki percentage ke mutabiq; admin aur har user ko bilkul sahi
  hisaab. AF-2026-000031: printing file nahi to WAITING_FOR_PRINTING +
  printing commission khatam. Admin status change par department commission
  nahi. Files aam taur par 10 MB se chhoti.
- **Audit (read-only, "Haroon Diploma Services" PROFIT_SHARE: AW D 25%, Fan
  25%, admin 50%)**: received 1,377,390; office exp 159,809 (members ke 25%
  EXPENSE debits theek); case exp 26,250; dept 1,500. Do ghaltiyan:
  (1) AF-2026-000011 — received ab 28,000 magar members ko 63,451 par
  31,725.5 (14,000 hona tha): payment RECEIVED se hatne / badalne / delete par
  profit share dobara chalta hi nahi tha (sirf naye RECEIVED par);
  (2) department commission pool se nahi katti thi (admin 100% bear).
  Natija: har member +9,237.75 zyada, admin net 576,440 (hona 594,915.5).
- **Fix (code)**: `profit-share.ts` — pool = received − case exp − is case ki
  DEPT_COMMISSION (clamp 0 hata — nuqsan bhi bant-ta hai), received 0 par bhi
  shares wapas 0; `syncProfitShare` (never throws) payment create / PATCH (har
  badlaav) / DELETE, case expense add/delete, creditDeptCommission ke baad.
  `removeDeptCommission`; files DELETE: case ki AAKHRI PRINTING file → PRINTING
  commission rows delete + case PRINTED ho to WAITING_FOR_PRINTING. Admin
  status route mein commission pehle se nahi (F22.4) — test se tasdeeq.
  Finance API per-office `profit.split` (PROFIT_SHARE): officeProfit, lines,
  adminPercent/adminShare, members share + ledger (farq audit).
  ProfitBreakdownModal: formula + "Profit ka hissa" (farq par laal note).
  Member detail API `officeProfit` + `OfficeProfitShareCard` (member "Mera
  account" + admin UserDrawer).
- **Upload ≤10 MB bina CORS**: `POST /api/office/cases/[id]/files/chunks`
  (3 MB tukde → `<key>.part<n>`, phir complete → jod kar key; prefix / naam /
  ≤4 tukde / tukda ≤3.5 MB / overwrite nahi); client fallback: photo shrink na
  ho sake aur ≤10 MB → tukdon mein, phir JSON register. Sirf >10 MB video ko
  CORS chahiye.
- **Verify**: tsc 0, lint 0, build exit 0. Rollback test 13/13 (pehle garbar;
  sync ke baad AW D / Fan = profit × 25%, admin = 50%; 000011 −8,862.75 har
  member; idempotent; payment hatna / delete; 000031 commission hatna +125;
  naya courier commission pool se; dusra office no-op). Chunk upload (local
  S3 mock, register intercept) 13/13: 8 MB PDF 3 tukde, byte-identical,
  content-type, tukde saaf, ghalat key / >10 MB / bara tukda / overwrite 400.
  Finance UI 12/12 (split API, modal formula + farq warning, member card).
- **Data repair (live, deploy ke baad)**: 000031 → WAITING_FOR_PRINTING +
  500 PRINTING commission delete; phir office ke tamam cases syncProfitShare;
  audit `case.status.repair` / `ledger.repair`.

## WAVE 41 (2026-10-27) — tamam offices ka finance audit + W40 live repair

- **Owner request**: "payment hatne / raqam badalne / delete par purana hissa
  reh jata tha" — ye fault tamam offices aur tamam users par check karo, jahan
  ho theek karo aur purane data ka hisaab bhi; baqi bataye hue masle bhi.
- **Code check**: FIXED_COMMISSION — `recomputeCaseFinancials` payment
  create / PATCH / DELETE, agreed / commission / remaining / discount badlaav
  sab par chalta hai (BR3.5 target vs ledger, COMMISSION_ADJUST / EXTRA_SHARE
  adjust) → fault nahi tha. SALARY — koi ledger credit nahi. PROFIT_SHARE —
  fault tha, W40 `syncProfitShare` se band. Case delete us case ki saari ledger
  rows hata deta hai (theek). Office expense delete member debits hata deta hai.
- **Audit (read-only, `scripts/office-finance-audit.cjs` — naya, repo mein)**:
  pehle 9 issues — Haroon: 000011 stale share (payment fault), 000026 / 000030
  / 000031 dept commission pool se nahi; 000031 PRINTING commission bina file.
  AW-Knj (FIXED_COMMISSION, 13 cases): commission + extra share sab target par.
  7363670 (SALARY): saaf. Office / case expense debits, orphan rows, null-member
  shares: koi nahi.
- **Live repair (W40 script, deploy ke baad; audit `case.status.repair` +
  `ledger.repair`)**: 000031 PRINTED → WAITING_FOR_PRINTING + 500 PRINTING
  commission delete (dept user 2,500 → 2,000, koi payout nahi hua tha);
  Haroon ke 11 cases syncProfitShare → 6 ADJUSTMENT rows (000011 −8,862.75 har
  member; 000026 / 000030 −125 har member).
- **Natija**: office profit 1,190,331 (1,377,390 − office 159,809 − case
  26,250 − dept 1,000); AW D 297,582.75, Fan 297,582.75 (account = formula,
  OK), admin 595,165.5. Audit dobara: **TOTAL ISSUES: 0**.
- **Baqi (owner action)**: R2 bucket CORS rule sirf 10 MB se bari video ke
  liye zaroori (W40 se 10 MB tak sab bina CORS).

## WAVE 42 (2026-10-27) — Medical Bmfq 2Y par Set of Attestations nahi + Setup "Sets copy"

- **Owner report**: "Medical Bmfq 2Y" case ka Set of Attestations dikhta hi
  nahi, 1Y ka dikhta hai; 2Y ke bhi wahi sets aur wahi dates ka formula.
- **Wajah (read-only)**: "Medical Bmfq 2Y" category par 0 CategorySet
  (1Y par 3). Sets sirf seed script (`seed-office-defaults.ts`) se bante the;
  Setup se bani nayi category par koi set nahi aur Setup mein set banane ka
  raasta hi nahi. Date engine category naam nahi, steps par chalta hai
  (`BMFQ_VERIFICATION` → MEDICAL formula) — same steps = same dates. "2Y BBTE"
  bhi 0 sets (1Y BBTE par 2) — owner ko bataya, chheda nahi.
- **Fix**: `lib/office/category-sets.ts` copyCategorySets (active sets +
  steps, same naam / order; target par usi naam ka set skip); `POST
  /api/office/setup/sets` { fromCategoryId, toCategoryId } (office:setup:write,
  revalidate setup cache, audit `category.sets.copy`); Setup → Case Categories:
  har category ke saath "N sets" chip (0 par amber) + "Sets of Attestations
  copy karein" form.
- **Live**: Medical Bmfq 1Y ke 3 sets → Medical Bmfq 2Y (audit
  `category.sets.copy`). Attestation commission ke per-set rates (1Y set (i)
  par 100) copy NAHI kiye — owner commission form se set kare.
- **Verify**: tsc 0, lint 0, build exit 0. Rollback test 6/6 (3 sets copy,
  naam / order / steps bilkul 1Y jaise, dobara copy skip, same category error,
  AF-2026-000012 par 1Y set (i) aur copy hue 2Y set (i) ki dates bilkul same:
  BMFQ 22 Oct, MoH 26 Oct).

## WAVE 43 (2026-10-27) — 2Y BBTE par 1Y BBTE ke sets

- **Owner request**: 1Y BBTE ke sets maujood, 2Y BBTE ke nahi — dono same.
- **Live (W42 `copyCategorySets`, audit `category.sets.copy`)**: "1Y BBTE" ke
  2 sets → "2Y BBTE": (i) Board + Back Navttc + Special Mofa + Saudi Embassy +
  Mofa Saudi, (ii) Board + Current Navttc + Special Mofa + Saudi Embassy + Mofa
  Saudi — same stepKeys → same dates ka formula. 2Y BBTE ke abhi 0 cases.
- **Note**: 1Y BBTE ke dono sets par dept user ka attestation commission 500
  (per set) hai; 2Y BBTE ke naye sets par commission rate copy NAHI kiya (raqam
  ki setting — owner commission form se lagaye).

## WAVE 44 (2026-10-27) — commission dobara (admin faisla), custom label, payments case detail + finance audit (report)

- **Owner request**: (1) printed / attested case ka status admin wapas kare
  to department ko commission dobara dena hai ya nahi — har dafa admin se
  poochha jaye; partner office mein ye doosri raqam shareholders ke hisse se
  bhi kate. (2) Admin custom label — case page + cases list par wazeh. (3)
  Payments list mein har row par "Case detail", wapsi usi page par. (4) Extra
  payment popup mein "Case detail" (naya tab). (5) Finance ka audit — sirf
  report.
- **DB**: migration `20261029120000_office_wave44` — Case.customLabel,
  customLabelColor, deptCommissionRounds (JSONB). **Live applied** (code se
  pehle).
- **Commission dobara**: `dept-commission.ts` — creditDeptCommission ka check
  ab per-CASE (koi bhi user) aur `deptCommissionRounds[kind]` (default 1) tak;
  doosri raqam ki remarks "(dobara #2)". `undoneDeptKinds(from, to)` (PRINTING
  → PRINTED, ATTESTATION → ATTESTATION_COMPLETE, COURIER → DELIVERED; CANCELLED
  nahi), `caseDeptCommissionCredits`. Status route: kaam wapas + commission
  ban chuka → faisla na ho to 409 `needsRecreditDecision`; "Haan" → rounds =
  credited + 1, "Nahi" → credited; audit `commissionDobara`. Printing se pehle
  ke status par wapas → isPrinted false / printedAt null. CaseStatusSelect:
  409 par isi modal mein har kaam ka sawal (raqam + naam), Haan / Nahi ke
  baghair Confirm band. case-files: WAITING_FOR_PRINTING par printing proof
  hamesha PRINTED (purani printing files ke bawajood — redo). Partner office:
  doosra commission syncProfitShare se pool se minus (W40).
- **Custom label**: PATCH /cases/[id] { customLabel, customLabelColor } sirf
  super admin; `CustomLabelChip` + `CUSTOM_LABEL_STYLES` (6 rang) — case
  command bar (admin "Label lagayein / badlein" popover), cases list, dept
  queues, DeptCaseView, FilingCaseView (slim / filing / limited payloads mein
  fields).
- **Payments**: /office/payments har row "Case detail" (from = current tab),
  tab URL `?tab=all` (history.replaceState) → wapsi usi tab par.
  ExtraAmountPopup `caseId` → "Case detail (naya tab)" (target _blank).
  Finance "Payments received" (mobile + desktop) "Case detail".
  `officeFetch` error ab server JSON `data` bhi deta hai.
- **Verify**: tsc 0, lint 0, build exit 0. Rollback 14/14 (undone kinds,
  rounds, "Nahi" → koi commission nahi, "Haan" → "(dobara #2)", teesri dafa
  nahi, doosra user bina ijazat nahi, purani file ke bawajood redo PRINTED,
  partner 000030 dobara 500 → members −250). Browser 15/15 (API 409 + sawal,
  Confirm band, recredit payload, label detail / list / dept queue, payments
  34/34 Case detail, ?tab=all wapsi, extra popup naya tab, finance case detail).
- **Finance audit (sirf report — kuch theek NAHI kiya; live data saaf:
  `scripts/office-finance-audit.cjs` 0 issues, office balance = members total)**:
  1. Discount "COMMISSION" ki DISCOUNT DEBIT row bina memberId → kisi member
     ke due / earning mein nahi katti; DISCOUNT type finance profit buckets
     mein nahi → admin profit commission part jitna kam. (Live rows: 0.)
  2. Bonus accept ki BONUS CREDIT row bina memberId → member ke account /
     due mein nazar nahi; "commission se" option ka koi asar nahi (dono option
     same). (Live: 0.)
  3. Period (month waghera) profit: received paymentDate se, shares /
     commissions / adjustments entryDate (banne ki tareekh) se → mahine ke
     hisaab mein farq ho sakta hai; all-time sahi.
  4. /api/office/finance `summary.profit` + `days` DEPT_COMMISSION, BONUS aur
     partner office expense ka admin hissa nahi ghatate (UI abhi profit
     bucket use karti hai — summary sirf API).
  5. Dashboard "Pending" CANCELLED cases bhi ginta hai (Finance nahi).
  6. Users table / dashboard dues sirf ACTIVE members — inactive member ka
     balance totals se gayab (liabilities mein shamil).
  7. Partner split (W40) current % se; ledger case snapshot % se — % badle
     to "farq" dikhega.
  8. FIXED_COMMISSION commission sirf case banane wale member ko; admin /
     cashier ne case banaya to memberId null (live: 0).
  9. Dept payout ki bookingOfficeId aakhri commission wale office se →
     per-office balance mein dept ki raqam (live: 0 payouts).

## WAVE 45 (2026-10-28) — Commission ka faisla (admin), office balance, bonus / discount member par

- **Owner request**: W44 audit point 8 (fixed office ki commission sirf case
  banane wale member ko) theek hai, magar admin commission office ka case banaye
  to poochha jaye "is case ka itna commission banta hai — booking office ko dena
  hai ya nahi?" — partial ka option bhi. Baqi audit points dobara gehrai se check
  karke sirf asal bugs theek karo; jo sahi hai usay mat chhero. (Owner ka "bonus"
  test asal mein extra payment / EXTRA_SHARE flow tha — wo sahi hai; BonusRequest
  aur DiscountRequest ki live rows 0.)
- **DB**: migration `20261030120000_office_wave45` — Case.commissionMode (TEXT),
  Case.commissionMemberId (FK BookingOfficeMember, SET NULL). Additive +
  idempotent. **Live applied** (owner ki ijazat se `prisma migrate deploy`, push
  se pehle — naya Prisma client naye columns select karta hai). Purane cases par
  dono fields null (koi data nahi badla).
- **Commission faisla**: cases POST — FIXED office + creator office ka member
  nahi + role booking_office nahi + grid > 0 → `commissionDecision` na ho to 409
  `needsCommissionDecision {amount, officeName, categoryName, members}` (koi write
  nahi, client picture upload se bhi pehle). FULL / NONE / PARTIAL (0 < x < grid)
  + memberId (akela active member khud; >1 par FULL/PARTIAL ke liye lazmi).
  `parseCaseInput` multipart mein commissionDecision JSON. Naya
  `CommissionDecisionPopup` (new case page): Haan poora / Nahi / Partial + raqam,
  member select, "Case banayein" faisle ke baghair band. `caseCommissionMemberId`
  (commission.ts) = commissionMemberId ?? creator member — recompute, discount,
  bonus sab isi se. Case PATCH category: NONE / PARTIAL par commission grid ke
  saath nahi badalti. Commission panel mein "Admin ka faisla" line.
- **Audit points dobara (W44 list)**:
  1. Discount — asal bug: DISCOUNT row bina member → member due nahi katta;
     finance buckets mein nahi. Ab: member par (caseCommissionMemberId),
     EARNING_TYPES (users, member detail, dashboard) + finance SHARE_TYPES /
     commissions bucket mein DISCOUNT; commission / partial sirf FIXED office
     (server 400 + UI mein sirf profit option). Live rows 0 → purana hisaab same.
  2. Bonus — asal bug: BONUS EARNING_TYPES mein tha magar row bina member → member
     ke account mein kabhi nahi aata. Ab requester member → case commission member
     → akela active member. Member card ka formula `account` bonus / discount ke
     baghair (warna ghalat "farq"). "Commission se / admin profit se" sirf note
     (pehle jaisa).
  3. Period timing — design (BR6): koi change nahi.
  4. summary.profit — sirf API, UI profit buckets use karti hai: koi change nahi.
  5. Dashboard pending — asal bug (finance ka comment "dashboard wala formula:
     non-CANCELLED"): ab CANCELLED bahar. Live cancelled cases 0.
  6. Inactive members — design (active list): koi change nahi.
  7. Partner split current % vs snapshot — live mein koi % nahi badla (farq 0);
     chhera nahi (risk > faida).
  8. Commission member — upar wala naya faisla.
  9. + LIVE bug: `officeBalances` aur office statement department rows (adminId)
     bhi gin rahe the → Haroon 76,165.5 (sahi 75,165.5), AW-Knj 40,500 (sahi
     39,500). Ab `adminId: null` — balance = members ka total. Dept payouts bhi
     isi se bahar (point 9).
- **Verify**: tsc 0, lint 0, build exit 0. Read-only harness (writes blocked,
  final POST mocked) 26/26: office balance 75,165.5 / 39,500 = members total,
  statement mein DEPT_COMMISSION nahi; 409 (Rs 3,000, AW-K), partial = grid /
  0 → 400, ghalat member 400, ghalat mode 409, multipart parse; dashboard /
  finance / users 200; popup (Nahi → NONE body, error par band, partial check,
  "AW-K ke account mein", PARTIAL 1000 + memberId body, case page par); 0
  write attempts. Migration ke baad rollback 14/14: columns + FK live, purane
  cases null, PARTIAL 1000 → HALF 500 + FINAL 500 AW-K par, NONE → 0 rows, FULL
  3000 AW-K, extra 50% → EXTRA_SHARE AW-K, member ka apna case pehle jaisa;
  rollback ke baad ledger / cases wahi. `office-finance-audit.cjs` 0 issues.
- **Next step**: owner live par admin se commission office ka naya case bana kar
  popup istemal kare; agla kaam owner ki nayi requirement se.

## WAVE 46 (2026-10-29) — Courier queue: address ki line + poora address view

- **Owner request**: courier tab ki list mein har case ka address ek line mein;
  ek line se lamba ho to click par poora address. List mein case number ke saath
  student ka naam, Roll ya Registration number. Poore address wale view par bhi ye
  sab.
- **API** (`cases/route.ts` GET): `dept=courier` par `courierAddresses` (dept worker
  sirf `office:courier:write` ke saath; admin / cashier / booking hamesha) → ek
  extra query `caseAddress.findMany({ caseId in page ids })` (createdAt asc),
  full + slim dono rows par `addresses [{id, address, label}]`. Doosri queues ka
  payload same.
- **UI** (`DeptQueue.tsx`): `AddressLine` (MapPin + truncate ek line,
  ResizeObserver se overflow → "poora", >1 address → "+N · poora"; bina address
  "Delivery address abhi nahi"; click stopPropagation → row ka case page nahi).
  Address view (dialog "Delivery address"): Case # (+ label chip), Student, Roll #,
  Reg #, Category, Office, har address (label / "Address N") whitespace-pre-line +
  Copy (clipboard toast), "Case detail", "Band karein". Courier rows mein naam
  (warna "Naam —") + "Roll … · Reg …" case # ke neeche. identityBlock ab ek
  `div.min-w-0` (mobile card header mein case # / naam / Roll / date bikharte the).
- **Verify**: tsc 0, lint 0, build exit 0 (pehli koshish next/font Google fetch
  aarzi fail — retry). Read-only harness (0 write attempts) 3 views × 17 checks
  ALL PASS (courier desktop + mobile, admin desktop): API 000022 address 132 chars,
  000010 [] , courier ko raqam nahi; Roll / Reg lines; address ek line (16px),
  "poora"; bina address message; click → view (case #, Student, Roll 1148404,
  Reg —, poora address aakhir tak, Copy + Case detail), case page nahi khula; row
  click → case page. Printing / attestation queues mobile + desktop screenshots
  theek, 0 page errors.
- **Next step**: owner ki nayi requirement.

## WAVE 47 (2026-10-29) — Courier do pages, files duplicate khatam, UI/UX duplicates

- **Owner request**: (1) courier tab mein "waiting for courier slip" aur
  "delivered" alag pages, tab khulte hi waiting. (2) Booking office ke case ke
  files tab mein printing / attestation files Courier hisse mein bhi dikhti thi —
  confusing; kisi bhi user / admin ke paas ho to khatam. (3) UI/UX check —
  duplication ki wajah se confusing cheezen theek.
- **Courier pages**: `deptQueueWhere("courier", history)` → history ? DELIVERED :
  WAITING_FOR_COURIER. `caseQueueCounts` + `deptDone.courier`. Cases page:
  courier par segmented tabs "Waiting for courier slip" / "Delivered" (counts,
  `history=1`). DeptQueue courier history: "Case dekhein" (Eye icon), empty
  messages. `originLabel` → "Courier delivered". Navbar badge (WAITING) = chip ab
  barabar (pehle chip 4 = waiting + delivered, badge 2).
- **Files**: CaseFilesTab Courier section ka "Printing + Attestation files (yahan
  dekhein)" block hata diya (main tabs + dept worker page dono; DeptCaseView mein
  ye block tha hi nahi). Printing / attestation files apne sections mein "Dekhein"
  (in-app viewer) se.
- **UI/UX survey** (admin / booking AW D / dept worker, case 000031 har tab ki
  screenshots) → theek kiya:
  1. Department commissions card Payments + History dono tabs mein → sirf History.
     Jumla "member shares se nahi kat-ti" partner office ke liye GHALAT tha (W40
     se pool se minus) → office type ke mutabiq.
  2. "Office account entries" mein DEPT_COMMISSION row "Office" ke naam credit
     (card ka duplicate + ghalat) → filter.
  3. Partner office par Money summary "Commission Rs 0" → tile sirf FIXED.
  4. "Set of Attestations: Set of Attestations (v)…" → naam pehle se prefix wala
     ho to dobara nahi.
  5. Dept worker page par do complete buttons (header + Files) → header wala
     `hideComplete` (Files wala FINAL file par wajah optional rakhta hai).
  6. Remarks tab par "new remarks" warning do dafa → `remarksOpen` par patti nahi.
  7. Queue rows: "Courier pending / Delivered" aur "Not printed" chips status chip
     ke duplicate → hata diye (upload ✓ action column mein). Courier # sirf ho to.
  8. Payments "Commission & remaining" partner formula text purana → (received −
     case expenses − department commission), office expenses alag.
  9. Live mein aik remark 8.4s baad dobara bana (000031) → remarks POST: same user +
     case + text 2 min ke andar → pehla lautata hai (audit / notification nahi).
     Purana duplicate remark live data mein waisa hi (delete nahi kiya).
  Command bar ka status chip rakha (sticky — scroll par kaam ka).
- **Verify**: tsc 0, lint 0, build exit 0. Read-only harness (0 writes) 54/54:
  courier (desktop, mobile, admin) API waiting/delivered + counts 2/2, tab khulte
  waiting selected, pages alag, "Case dekhein"; case 000031 booking + admin: koi
  commission tile nahi, "yahan dekhein" nahi, printed proof 1 dafa, card sirf
  History + sahi jumla, DEPT_COMMISSION row nahi, set double nahi, remarks warning
  1; 000022 fixed: tile + "company deti hai"; dept page ek complete button.
- **Next step**: owner ki nayi requirement.

## WAVE 48 (2026-10-29) — Courier slip: list se hi upload, WhatsApp jaisa preview + crop

- **Owner request**: courier tab ki list mein slip upload ka button detail page par
  le jane ki bajaye wahin upload kare. Tasveer chun kar upload karte hi WhatsApp ki
  tarah khud preview, crop ka option. Ek dafa mein kai slips chuni ja saken magar
  preview mein izafi delete karna zaroori; ek se zyada slips ke liye dobara upload
  option.
- **Naya** `components/office/case/CourierSlipUploader.tsx` (dark full-screen
  dialog "Courier slip preview"): case # + naam / Roll / Reg; Crop (frame: 4 kone +
  4 kinare + move, pointer capture, touch-none, teen hisson ki lakeerein, Reset /
  Cancel / Done) aur Rotate 90°; thumbnails strip har slip par (X) delete; >1 slip
  par amber hidayat + hara upload button band; sab delete → band. Upload: edit na ho
  to asal file, warna canvas (rotation + crop, lambi taraf 2400, JPEG 0.9) →
  `uploadCaseFiles({ department: "COURIER", files: [1] })` (wahi direct R2 /
  server / chunked raasta, office:changed). PDF slip → card, crop nahi, as-is.
- **DeptQueue**: `canUploadSlip` (cases page: `office:courier:write`) → courier rows
  par `courierActions`: sr-only `<input type=file multiple accept=image/*,pdf>`
  ka click (detail page nahi). Waiting row: "Courier slip upload karein"; upload
  ke baad "Slip upload ho gayi ✓" + "Aur slip add karein"; Delivered page: "Aur
  slip add karein". Bina permission (maslan cashier) pehle jaisa detail link.
- **Verify**: tsc 0, lint 0, build exit 0. Browser (desktop + mobile 390, upload
  network mocked, courier list / auth asal JSON — local se Supabase baar baar
  timeout) 43/43: picker multiple, detail page nahi, chunte hi preview, 3 / 2 slips
  par upload band + hidayat, 1 par khula; crop frame (se + nw kheench) → JPEG
  563x376 (~40%); crop mode mein upload band; sirf 1 file presign + register
  COURIER; toast "… Delivered"; row ✓ + "Aur slip add karein"; rotate → 900x1366;
  PDF as-is; aakhri delete → band; Delivered page buttons; 0 page errors, 0 DB
  writes. Thumbnail X badge clip theek (pt / pr).
- **Next step**: owner live par courier user se asal slip upload kar ke dekhe.

## WAVE 49 (2026-10-29) — Courier tab ki duplication khatam

- **Owner** (screenshot, courier user): courier page par duplication — confusing.
  Wahan: navbar Printing / Attestation / Courier tabs + page par dobara "All cases /
  Printing queue / Attestation queue / Courier queue" chips; courier ginti 2 teen
  jagah (badge, chip, Waiting tab); har row par "Waiting for courier slip" chip
  jabke page hi wahi; heading "Cases (2)".
- **Fix** (`cases/page.tsx`): dept chips sirf `admin.role === "admin"` (OfficeNav
  ke dept tabs + Cases ka rule same hai — office users ke liye poora dohraav);
  filing History checkbox sab ke liye. Heading `DEPT_HEADINGS` (Filing / Printing /
  Attestation / Courier), courier par ginti nahi (tabs par hai). Admin ka active
  Courier queue chip bina ginti. `DeptQueue` identityBlock: printing / courier par
  status chip nahi.
- **Verify**: tsc 0, lint 0, build exit 0. Browser (courier desktop + mobile, admin;
  courier list asal JSON — DB flaky) 19/19: heading "Courier", office user ko chips
  0, admin ko chips + bina dohri ginti, Waiting 2 / Delivered 2 tabs, rows par
  "Waiting for courier slip" / "Delivered" chip nahi, 0 page errors, 0 writes.
- **Next step**: owner ki nayi requirement.

## WAVE 50 (2026-10-30) — Booking office ko courier slip nazar nahi aati thi

- **Owner**: shikayat — booking office ko upload ki gayi courier slip show nahi
  hoti; mobile par bhi check karo, jo fault ho theek karo.
- **Jaanch** (live read-only + local server, AW-K token): live mein 2 slips
  (000022, 000017 — AW-Knj). API / files route / access sab theek (AW-K ko slip
  milti thi). Asal faults: (1) slip sirf Files tab ke aakhri (Courier) section
  mein — Overview mein "Delivered" magar slip ka zikr nahi; (2) mobile par case
  tabs horizontal scroll — Files / Remarks / History screen se bahar chhupe;
  (3) slip upload par notification sirf admins ko (dono purani slips → sirf
  Alfarooq Admin), booking office ko pata hi nahi chalta; (4) Files tab ki list
  sirf mount par load — khuli ho to nayi slip nahi aati.
- **Fix**: `case-detail.ts` payload mein `courierSlips` (COURIER rows, stable
  links); `CaseOverviewTab` full variant mein sab se upar `CourierSlipsPanel`
  (thumbnail, tareekh + courier #, Dekhein → CaseFileViewer, Download; HEIC /
  pdf par icon); `cases/[id]/page.tsx` tab bar mobile par `grid-cols-3` (icon
  upar, label neeche), sm+ par wrap; `notifications.ts` `notifyCaseOffice`
  (creator + office ke active booking_office users) → files POST mein COURIER
  upload par; `CaseFilesTab` slip count badalne par list dobara load.
- **Verify**: tsc 0, lint 0, build exit 0. Browser 34/34 (AW-K desktop 1366 +
  mobile 390, admin, courier worker): API courierSlips 1/1/0; card Client info se
  upar (mobile par pehli screen mein); thumbnail + viewer mein tasveer; Download
  link; 6 tabs screen ke andar (mobile 3x2); Files tab Courier 1; 000017 par card;
  bina slip case par card nahi; dept worker par card nahi (dohraav nahi); live:
  slip aane par Files tab 13s mein khud taaza; asal file route 5/5 302 → R2;
  0 errors, 0 DB writes. Notification recipients (read-only): 000022 → AW-K;
  000010 → Fan, AW D.
- **Note**: purani 2 slips ki notification booking office ko kabhi nahi gayi —
  backfill nahi kiya (live write); ab card se seedha nazar aati hain.
- **Next step**: owner ki nayi requirement.

## WAVE 51 (2026-11-04) — Department kharche, wapsi ki request, commission office ka expense rule

- **Owner request**: courier permission wala user slip upload ke saath courier amount
  bhi daale → us case ka expense (partner office: shareholders se pehle ki tarah %
  ke mutabiq minus; commission office: default commission se NAHI katta, magar admin
  office ka overall % rule (0–100) set kar sake aur kisi bhi case ke expense par khud
  % laga sake). Courier / attestation / printing user "Other expense" (comment lazmi)
  bhi daale. Dono ka total + "Admin se wasooli baqi" user ko; admin pay kare to
  request (alag alag). Admin ke "members ka due" ke saath "payable expenses".
- **Owner ke jawab (AskUserQuestion)**: (1) Other expense kisi case se nahi — sirf
  admin ke profit se minus. (2) Partner office: pehle jaisa % ke mutabiq. (3) Office
  ka % rule (aur commission amount) sirf NAYE cases par; kisi khas expense par admin
  ka % mojooda commission se minus. (4) Department commission ki payment bhi request
  + accept se.
- **DB**: migration `20261104120000_office_wave51` (additive + idempotent):
  BookingOffice.expenseDeductPercent, Case.expenseDeductPercent (default 0),
  CaseExpense.commissionDeductPercent / kind / paidByAdminId,
  CompanyExpense.paidByAdminId, naya table DeptPayoutRequest. Backfill: purane
  `deductFromCommission = true` expenses → commissionDeductPercent 100 (ledger rows
  wahi rehti hain). **Live par abhi apply NAHI** — owner ki ijazat ke baad
  `prisma migrate deploy`, phir push (naya Prisma client naye columns select karta hai).
- **Hisaab** (BR19): `lib/office/expense-deduction.ts` `syncCommissionExpenseDeductions`
  (FIXED office: har expense amount × (admin % ?? case rule %) → EXPENSE DEBIT case ke
  commission member par, remarks `Commission expense [<id>]:`; idempotent, farq na ho
  to purani row nahi chhedi; member na ho to kuch nahi). Case expense POST ab isi se
  (pehle creator member — ab §W45 commission member). PATCH /cases/[id]/expenses
  (super admin) % badalta hai. `lib/office/dept-expenses.ts` totals (kul / paid =
  accepted / pending / baqi). Courier kharcha = CaseExpense (kind COURIER) →
  syncProfitShare (partner pool) + rule; Other = CompanyExpense (DEPT_OTHER) → sirf
  companyExpenses. Wapsi ledger mein nahi (profit par asar nahi). Commission request
  accept → wahi PAYOUT DEBIT (adminId) — purana `dept-commissions/payout` route hata.
  Case delete par user ka courier kharcha Other kharcha ban kar rehta hai.
- **API**: POST /cases/[id]/dept-expenses (courier), GET/POST/DELETE /dept-expenses
  (user apna 24 ghante tak hata sakta hai), GET/POST /dept-payouts, POST
  /dept-payouts/[id] {accept|reject}, PUT /setup/booking-offices/[id]/expense-rule,
  summary route + pending / courier / other; finance member drawer "Case expense
  (commission se): …".
- **UI**: CourierSlipUploader mein "Courier amount (Rs)" (optional, upload ke baad
  save; fail par saaf paigham); case page (dept worker + cross-office) "Courier kharcha
  (aap ka)" card; DeptMyAccount: payment requests "Mil gaya / Nahi mila", commission,
  Courier kharcha (kul / wapas / Admin se wasooli baqi), Other kharcha (add form,
  comment lazmi), history; admin Finance: KPI "Payable expenses", "Department kharche"
  section (Pay courier / other alag, Details drawer, pending requests Cancel),
  commission Pay = request; cashier view mein bhi; booking user ke paas dept permission
  ho to us ke Finance par bhi; case History → Case expenses: Courier / "X ne diya —
  admin se wapsi" chips + commission office par "Commission se minus: X% · Rs" + admin
  dropdown (case ka rule / 0 / 25 / 50 / 100 / apni %); Setup → commission office →
  "Expenses commission se minus" (0 / 50 / 100 / custom, sirf naye cases).
- **Audit script** `office-finance-audit.cjs`: case expense debit = amount × effective %.
- **Verify**: tsc 0, lint 0, build exit 0. Offline test (fake db, scratchpad)
  `syncCommissionExpenseDeductions` 9/9: rule 0 → koi row nahi; case rule 50% → 250
  member par; idempotent; admin 100% → 500 (ek row); admin 0% → row hat gayi; partner
  office par kuch nahi; member na ho → purani row waisi; purani W21 row (barabar
  target, doosra member) nahi chhedi; 33.33% → 33.33 W45 member par. Browser check
  NAHI hua — local server live DB par chalta hai aur migration abhi live par nahi
  (naye columns ke baghair case queries fail hoti).
- **Next step**: owner ki ijazat se live par `npx prisma migrate deploy` (additive),
  phir push; live par: courier user slip + amount → case expense + Mera account baqi;
  Other kharcha; admin Pay (request) → user "Mil gaya"; commission office ka case:
  expense % dropdown; `node scripts/office-finance-audit.cjs` 0 issues.
- **Live (2026-11-04, owner ki ijazat se)**: `prisma migrate deploy` → wave51 applied;
  read-only check: 6 case expenses, kisi par flag / % nahi, kisi office / case par
  rule 0 ke ilawa nahi, Commission expense rows 0 — purana hisaab bilkul wahi.
  `office-finance-audit.cjs` TOTAL ISSUES 0. Phir push (61a552b; pehli koshish
  `wideph6` account par 403 — owner ne sahi account lagaya).

## WAVE 51.1 (2026-11-04) — Courier kharcha list se hi

- **Owner**: courier kharcha add karne ka option list par hi "Courier slip upload
  karein" button ke neeche ho — amount likh kar aage "Add" button; slip button thora
  upar taake jagah bane.
- **UI** (`DeptQueue` courierActions): slip button ke neeche input (Courier amount Rs)
  + teal "Add" (POST /cases/[id]/dept-expenses; Enter se bhi; mobile card par Enter
  case nahi kholta); row par apna total "Courier kharcha Rs X ✓"; block `-mt-1`,
  button min-h 36px. Slip preview (CourierSlipUploader) ka amount khana hataya —
  ek hi jagah (W48 jaisa wapas).
- **API** (cases GET `dept=courier`, courier permission): har row par
  `myCourierExpense` = is user ke daale hue COURIER expenses ka total (sirf apna).
- **Verify**: tsc 0, lint 0, build exit 0. Browser check NAHI — live DB se user data
  parhne ki ijazat nahi mili (auto-mode ne roka); owner live par dekhe.
- **Next step**: owner courier tab par amount add kar ke dekhe (desktop + mobile).

## WAVE 52 (2026-11-05) — Department kharche admin ke review ke baad hi system mein

- **Owner request**: courier / attestation / printing ka koi bhi kharcha (case ka
  courier ya general) pehle admin ke paas review request; jab tak admin accept na
  kare system mein apni jagah add na ho; accept par W51 wala nizam. Admin ke liye
  Payments tab mein sub-tab, pending ki ginti, purane accepted bhi nazar aayen; UI
  asaan. (Saath mein W51.1 ke "Rs 350 ✓" ka matlab example se samjhaya.)
- **DB**: migration `20261105120000_office_wave52` — naya table DeptExpenseRequest
  (additive, idempotent; koi purana table nahi badla).
- **Design**: pending kharcha ALAG table mein — CaseExpense / CompanyExpense ko status
  column dene ki bajaye (warna har formula / report ko filter karna parta, ghalti ka
  khatra). Manzoori par hi asal row → W51 formulas bilkul wahi.
- **API**: POST /cases/[id]/dept-expenses aur POST /dept-expenses ab request banate
  hain (super admin ka apna courier kharcha seedha); GET /dept-expense-requests
  (?status, ?countOnly=1; admin sab, user apne), POST /dept-expense-requests/[id]
  {accept (amount?) | reject (note) | cancel (user, PENDING)}; dept-expenses GET +
  `reviews`, DELETE sirf office:expenses:write; nav-counts `payments` (admin) =
  pending payments + review baqi (+ `pendingPayments`, `deptExpenseReviews`); courier
  list `myCourierPending`; case detail `myDeptExpenses` = manzoor + review + wapas.
- **UI**: Payments page (super admin) upar "Payments" / "Department kharche (N)"
  (`?view=expenses`, notification link); `components/office/payments/DeptExpenseReviews`
  (info patti, Review baqi / Manzoor shuda / Wapas kiye + counts, card: user + role +
  qism, case link + student / Roll / Reg / office, comment, tareekh, "Manzoor karne
  par: …" asar, raqam input + Manzoor / Wapas (wajah)). Finance "Department kharche"
  par amber patti "N kharche review mein → Review karein". User: courier list "Rs X
  manzoor · Rs Y review mein", case card status chips + wapas lein, Mera account mein
  "Admin ke review mein" (cancel) + wapas (wajah) + "Manzoor shuda".
- **Verify**: tsc 0, lint 0, build (neeche). Offline test (fake tx) accept 8/8:
  courier → CaseExpense (paidBy / createdBy user), rule 0 → koi debit nahi, ACCEPTED +
  link, dobara accept band, raqam 300 (bheja 350), 50% rule → 150 member par, delete
  case → Other, OTHER → DEPT_OTHER.
- **Live (2026-11-05, owner ki ijazat se)**: build exit 0; `prisma migrate deploy` →
  wave52 applied (sirf naya table); push 6dee05c. Browser check nahi (live data parhne
  ki ijazat nahi). Note: W51 aur W52 ke darmiyan kisi user ne kharcha daala ho to wo
  pehle hi system mein hai (review se pehle wala) — admin Finance → Department kharche
  → Details mein dekh / hata sakta hai.
- **Next step**: owner live par: courier user list se amount Add → admin Payments →
  "Department kharche" → Manzoor / Wapas; user ke Mera account mein status.

## WAVE 53 (2026-11-05) — "Other expenses" naam + Mera account ki tarteeb

- **Owner request**: departments mein "Other kharcha" ka naam "Other expenses", add par
  "New other expenses". Mera account: commission total line ke foran baad courier
  expense line, phir other expense line; phir commission detail, courier detail, other
  detail; phir baqi. Admin teeno mein se jo bhi pay kare us ki line usi ke neeche.
- **UI**: `DeptMyAccount` dobara: `SummaryLine` (naam | kul | wapas mila | admin se
  wasooli baqi; review mein raqam ka note) × 3, har line ke neeche `paymentsUnder(kind)`
  (PENDING DeptPayoutRequest, Mil gaya / Nahi mila); detail sections; New other
  expenses form; Payment history (commission wasool + decided requests). Labels:
  `DEPT_PAYOUT_KIND_LABELS.OTHER_EXPENSE`, admin DeptExpenses / drawer, review card,
  review notifications → "Other expenses". Koi API / hisaab / DB change nahi.
- **Verify**: tsc 0, lint 0, build exit 0. Browser check nahi (live data ki ijazat nahi).
- **Next step**: owner department user se Mera account (desktop + mobile) dekhe.

## WAVE 54 (2026-11-06) — Kharchon ki advance wapsi + case delete par admin ka faisla

- **Owner**: (1) kharcha advance mein bhi ja sakta hai — tab kharcha minus mein dikhe.
  (2) case delete par courier kharcha khud "Other" na bane — system admin se poochhe:
  Other expenses (sirf admin) / isi jagah rahe / har jagah se reverse. Sawal (AskUserQuestion):
  "isi jagah" = usi office par rahe (shareholders % / commission member utna hi, user ki
  wapsi baqi); reverse par wapsi de chuke hon to user ka hisaab minus — dono par haan.
- **DB**: migration `20261106120000_office_wave54` — OfficeExpense.paidByAdminId (+ index).
- **Advance**: dept-payouts POST se kharchon ki "baqi se zyada nahi" had hata di (sirf
  dept user check). DeptExpenses: tamam dept users ki rows (activity wale upar), baqi ≤ 0
  par "Advance" button, MoneyCell "advance diya hua"; DeptPayModal amber advance warning;
  KPI payable = musbat baqi, advance hint; Mera account line minus par "Advance mila
  (minus)" red.
- **Case delete**: `lib/office/case-delete-expenses.ts` (load, 409 payload, batch ops
  OTHER / OFFICE / REVERSE); cases/[id] DELETE `?deptExpenses=` (na ho to 409, koi write
  nahi), faisla audit entity "CaseDelete". DeleteCaseButton: 409 par usi dialog mein
  kharchon ki list + teen radio options (office type ke mutabiq asar likha) + review
  wale kharchon ka note. deptExpenseTotals courier mein OfficeExpense.paidByAdminId;
  dept-expenses GET courier list mein bhi (delete Office expenses se). Audit script:
  paidByAdminId wale office expense par sirf "debits ≤ amount".
- **Verify**: tsc 0, lint 0, build exit 0. Offline test (prisma createMany mock) 9/9:
  OTHER → DEPT_OTHER + paidBy; REVERSE → kuch nahi; partner snapshot 40/25% → 400 / 250
  `Office expense share [id]`; bina snapshot active 30/20 (inactive skip); FIXED 500 →
  usi member `Commission expense share` + flag; FIXED 0 / SALARY → sirf office expense;
  409 payload. Browser check nahi (live data ki ijazat nahi).
- **Live (2026-11-06, owner ki ijazat se)**: `prisma migrate deploy` → wave54 applied;
  push 4eb6c9c.
- **Next step**: owner live par: (a) kisi dept user ko baqi se zyada wapsi bhej kar accept
  → Mera account line "Advance mila (minus)"; (b) department kharche wala case delete
  kar ke teeno options ka sawal dekhe.

## WAVE 55 (2026-11-07) — Bykea kharcha (case par, wapsi Other expenses mein)

- **Owner**: courier list mein jaise courier kharcha, waise hi har case ke saath Bykea
  kharcha; booking office ke users ke account se pehle wale formula se kate, magar
  courier department ko Other expenses mein dikhe; admin review ke baad hi system mein.
- **DB**: migration `20261107120000_office_wave55` — OfficeExpense.kind (additive).
- **Server**: `dept-expenses.ts` BYKEA_EXPENSE_KIND, CASE_DEPT_EXPENSE_KINDS,
  `reimbursementBucket` (BYKEA → other); totals CaseExpense / OfficeExpense
  groupBy kind. Request kind BYKEA; accept → CaseExpense kind BYKEA (case na ho →
  Other). POST /cases/[id]/dept-expenses `kind` (default COURIER, "Bykea charges").
  dept-expenses GET: case expenses bucket ke mutabiq (Bykea → `other` case link ke
  saath) + `deleteKind`; DELETE kind BYKEA. Courier list API `myBykeaExpense /
  myBykeaPending`. Case delete OFFICE → OfficeExpense.kind. Case items + `kind`.
- **UI**: DeptQueue slip ke neeche `expenseLine` × 2 (Courier teal, Bykea violet; har
  line par "manzoor / review mein"); CourierExpensesCard Courier / Bykea toggle + chip;
  review card "Bykea kharcha (user ki wapsi Other expenses mein)" + case info + asar;
  Mera account Other reviews mein Bykea + note; admin case expenses "Bykea" chip;
  DeptExpenseList row.deleteKind.
- **Verify**: tsc 0, lint 0, build exit 0. Offline: accept BYKEA → CaseExpense kind
  BYKEA / delete case → company; bucket BYKEA → other; purane 8 accept tests pass.
- **Live (2026-11-07, owner ki ijazat se)**: `prisma migrate deploy` → wave55 applied;
  push b57deaf. Browser check nahi (live data ki ijazat nahi).
- **Next step**: owner live par courier user se kisi case par Bykea amount Add → admin
  Payments → Department kharche → Manzoor → courier user ke Mera account mein "Other
  expenses" mein; case ke History → Case expenses mein "Bykea" chip.

## WAVE 56 (2026-11-08) — Filing tabs, dobara-kaam commission kharcha, edit error, extra services, extra ke tukre

- **Owner**: (1) print ho chuka case filing queue mein na rahe — admin + filing ke liye
  do tabs "Pending for file" / "Filing complete", count sirf pending. (2) admin status
  peeche + commission dobara "Haan" → wo commission case ka kharcha bhi, booking office
  users se formula ke mutabiq minus. (3) booking office ko naam / tasveer badalne par
  agreed wala error. (4) extra services: booking office case par book kare (amount,
  agreed mein), list mein naam + amount, kul agreed par hover / click breakdown;
  reissue (filing ko wapas, remarks lazmi, nayi tasveer), attestations (AI date),
  musadiqa (admin remark + queue Applied / Attested), custom (admin "Complete");
  reissue → printing commission dobara (kharcha), attestation → attestation commission,
  musadiqa / custom → koi commission nahi. (5) extra payment: pehle tay shuda dobara
  nahi, sirf nayi baqi (misaal 3,000) ka sawal; % ke ilawa Rs ka option + saaf jumla.
  Partner office ke liye pehle wale formula; koi kharcha do dafa / ek dafa bhi na chhoote.
- **Owner ke jawab**: ek booking mein kai hissay + ek amount; reissue ke baad courier
  dobara aur courier commission bhi; commission office mein wahi case expense rule;
  service ki amount par office ko hissa nahi (commission asal agreed par).
- **DB**: migration `20261108120000_office_wave56` — Case.extraServicesAmount /
  deptCommissionChargeFrom / filingRoundAt, CaseExpense.deptLedgerEntryId, CaseService,
  ExtraShareTranche (+ purane % faisle → ek tukra, wahi raqam).
- **Server**: `case-services.ts` (book / update / serialize, legacy tukra agreed barhne
  se pehle), `extra-share.ts` (tukron ka hisaab + applyExtraDecision), commission.ts
  (base agreed, tukre), dept-commission.ts (chargeFrom → CaseExpense DEPT_COMMISSION +
  rule; removeDeptCommission mirror bhi), status route chargeFrom, profit-share pool aur
  finance mein mirror exclude (member hissa deptCommissions se ghata), case-files
  (filingRoundAt; reissue print → attestation baqi na ho to complete), evaluateCaseCompletion
  (service attestations), filing tabs / musadiqa queue (deptQueueWhere, counts), cases
  PATCH fix, routes: /cases/[id]/services (POST / PATCH), /services/[serviceId]/image,
  commission route (extraDecision), case delete service tasveer R2 cleanup; audit script.
- **UI**: cases page filing do tabs + wazahat, admin "Musadiqa" chip + Applied / Attested,
  rows par "Extra: naam · Rs" + admin Attested / Complete, Agreed hover / click
  (AgreedBreakdown); case Overview "Extra services" panel + ExtraServiceModal + Agreed
  tile breakdown; dept view services (bina raqam); FilingCaseView + filing / printing
  rows reissue hidayat; ExtraAmountPopup % ya Rs; commission panel tukron ki list
  (Badlein / Faisla karein); expenses mein "Department commission (dobara kaam)" chip
  (delete nahi); status sawal mein "Haan" ka matlab.
- **Verify**: tsc 0, lint 0, build exit 0. Local Postgres (scratchpad, port 55432, live
  nahi) par tamam 26 migrations; dummy-data simulation 55/55 (owner ki misaal: 5000 →
  Rs 2000, service, 13000 → sirf 3000, bogus → wapas; reissue 50% rule: printing +
  courier dobara kharcha, 250 + 150 minus, admin 100%, file delete par sab saath hata;
  partner 30/20: har qadam pool sahi, dobara attestation / courier sirf EK dafa, musadiqa
  koi commission nahi); legacy % case conversion (idempotent, ledger same, service ke
  baad bhi 2500 qaim, 13000 → 3000); audit script 0 issues; dev server (local DB) HTTP
  26/26 (verify popup, booking edit fix, Rs faisla, services, filing tabs, musadiqa,
  delete 409 → OFFICE) + 6 pages 200. Chrome extension connect nahi tha — screen
  screenshot nahi.
- **Live (2026-11-08, owner ki ijazat se)**: `prisma migrate deploy` → wave56 applied
  (purane % faislon ke tukre samait); live read-only `office-finance-audit.cjs` TOTAL
  ISSUES 0 (naye rules: asal agreed, tukre, pool bina mirror); push 4f82524.
- **Next step**: owner live par: (a) filing tab ke do hisse; (b) booking office se case
  par "Extra service book karein" (reissue remarks ke saath / attestation / musadiqa /
  custom) → list mein "Extra: naam · Rs", Agreed par click; (c) extra payment par popup
  mein "Seedhi raqam (Rs)"; (d) admin Cases → Musadiqa chip; (e) status wapas + "Haan"
  → case expenses mein "Department commission (dobara kaam)". Chrome extension connect
  ho to UI screenshot check.

## WAVE 57 (2026-11-09) — Delete ke baad purana data zinda nahi, status "Attestation" list, reissue tasveer

- **Owner**: (1) admin ne payment delete ki → bonus (extra share) wapas hua (theek), magar
  payment badli raqam ke saath dobara upload ki to system ne purani agreed / extra aur
  purana bonus formula utha liya — "changes data base sy permanent nahi hati"; aisa "hard
  coded ya temporary delete" jahan bhi ho, theek karo. (2) admin status change mein
  Attestation chunein to "attestation select karne ke baghair status nahi badlega" — magar
  case ki attestations ki list dekhne / chunne ka UI hi nahi. (3) extra service reissue
  mein tasveer upload ka option dikhta hai, chalta nahi.
- **Wajah**: (1) `ExtraShareTranche` payment kam hone par sirf "0 nisbat" par so jata tha;
  nayi payment se received wapas receivedAt tak pahunchte hi purana tukra (purani 5,000
  extra + purana 50%) zinda. Saath `Case.extraSharePercent` (purana %) case par reh jata
  aur recompute ka lazy legacy conversion use dobara tukra bana deta. Isi tarah partner
  case ka `profitShareSnapshot` (purane %) aur payment se aaya stage (WAITING_FOR_FILE /
  courier) payment hatne ke baad bhi rehte. (2) dropdown ka sada "Attestation" option
  bina step ke server ko jata tha. (3) file input checkbox ke `<label>` ke andar ek span
  mein tha jis par `onClick preventDefault` — is se file picker khulta hi nahi tha.
- **Server**: `commission.ts` — tukra jis ka valid < 1 (aur baad wale) PERMANENT delete,
  `droppedExtraDecisions`, option `resetExtraDecisions` (case PATCH agreed, remaining
  accept / edit, discount accept), lazy legacy conversion hataya, stray `extraSharePercent`
  null. `extra-share.ts` — `extraSharePercent` ab nahi likhta. `case-services.ts` —
  `ensureLegacyExtraTranche` hataya. `case-detail.ts` — legacy check hataya.
  `profit-share.ts` — sab wapas → snapshot + finalizedAt null. `workflow.ts` —
  `regressStageAfterPaymentLoss` (payments PATCH jab pehle RECEIVED thi + DELETE; audit
  log mein `caseStatus` / `extraFaislaKhatam`; DELETE ka audit ab after() mein).
  services route — upload ki ghalat qisam / badi file → 400 saaf paigham.
- **DB**: migration `20261109120000_office_wave57` (schema nahi badla, sirf data):
  purana % jahan extra thi aur tukra nahi → tukra; `extraSharePercent` sab null; so rahe
  tukre delete + EXTRA_SHARE ledger reconcile (`system-wave57` row, member attribution);
  partner case jahan sab 0 → snapshot null. Idempotent (dobara chalane par 0 rows).
- **UI**: `CaseStatusSelect` — "Attestation — step chunein…" → modal mein case ki
  attestations (number, naam, Pending / Jaari / Done, tareekh) radio list, step ke baghair
  Confirm band, koi attestation na ho to amber paigham. `ExtraServiceModal` — reissue
  remarks + tasveer label se bahar, "Nayi tasveer (optional)" button, file naam + size +
  hatane ka X; `prepareFileForServer` (upload-files.ts) 4 MB se badi photo browser mein
  chhoti; network / 413 par saaf paigham.
- **Audit script**: so raha tukra ya bacha `extraSharePercent` = ISSUE; partner sab-wapas
  snapshot = note.
- **Verify**: tsc 0, lint 0, build exit 0. Local Postgres (scratchpad, port 55432, live
  nahi): migration pehle se banaye purane data par (A–G: so raha, aadha so raha 1500 →
  DEBIT 1500, purana 40% → tukra, % null, partner snapshot) + simulation 40/40 (owner ki
  misaal: 60,000 → 50% → delete → 62,000 par naya 7,000 sawal; raqam kam / wapas barhi →
  purana Rs zinda nahi; sirf baad wala tukra hata; agreed edit → naya sawal; service ke
  baad tay shuda qaim; idempotent; courier / filing stage wapas aur PRINTED par nahi;
  partner snapshot reset aur naye 25% se); W56 simulation 55/55 + W56 HTTP 26/26
  (regression nahi); dev server (local DB, R2 band) HTTP 17/17 (verify → delete →
  FIRST_PAYMENT_PENDING → naya 7,000 sawal, agreed edit, status Attestation 400 / 200,
  reissue .txt → 400, multipart reissue 201, 3 pages 200). Chrome extension connect nahi
  tha — screenshot nahi; asal tasveer R2 par upload test nahi kiya (live storage).
- **Live (2026-11-09, owner ki ijazat se)**: `prisma migrate deploy` → wave57 applied;
  live read-only `office-finance-audit.cjs` TOTAL ISSUES 0 (naye checks: so raha tukra /
  bacha % — koi nahi); push 98a0986. Browser check nahi (Chrome extension connect nahi).
- **Next step**: owner live par: (a) kisi test case ki payment delete →
  dobara upload → naya extra sawal; (b) status dropdown "Attestation — step chunein…";
  (c) extra service reissue par tasveer chunein (file naam dikhe) aur book karein.

## WAVE 58 (2026-11-09) — Client picture filing department ko (dekhein + download)

- **Owner**: case ke client info mein tasveer attach ho to filing department ko nazar nahi
  aati — zaroor dikhe, aur filing use dekh aur download bhi kar sake.
- **Wajah**: filing queue list (jahan filing ka saara kaam hota hai — upload bhi list se)
  mein tasveer ka koi hissa hi nahi tha; sirf `role = filing` ke detail view mein thumbnail
  tha (download nahi, signed URL 15 min baad expire); doosre office ka case kholne wale
  filing-permission user ke limited view mein tasveer thi hi nahi.
- **Server**: naya route `cases/[id]/client-picture` (GET, `?download=1`, access: apna scope
  ya cross-office FILING permission; signed URL redirect, Cache-Control 10 min);
  `clientPictureVersion()` (workflow.ts); payloads mein `hasClientPicture` /
  `clientPictureVersion` — serializeFilingCase (filing list + detail + dept slim rows),
  cases list full row, limited detail (sirf FILING), full detail (version).
- **UI**: naya `ClientPictureButton` (thumbnail, PDF icon, Dekhein → CaseFileViewer zoom +
  Download, Download link; row click se case nahi khulta) — DeptQueue filing row (dono
  tabs) + filing / sticker upload modal, FilingCaseView, DeptCaseView (FILING), CaseOverviewTab.
- **DB**: koi migration nahi.
- **Verify**: tsc 0, lint 0, build exit 0. Local Postgres + dev server (R2 dummy creds, koi
  asal upload nahi) HTTP 19/19: filing role view 302 signed URL + cache header, download
  attachment naam, bina tasveer 404, filing list / detail flags + version, cross-office
  filing user limited detail + slim row + route 302, cross-office printing user nahi (404),
  doosra office 404, admin detail / queue / download, bina login 401, filing pages 200.
  Chrome extension connect nahi tha — screen par thumbnail ka screenshot check nahi.
- **Next step**: owner live par filing user se: Filing queue → tasveer wale case ki row par
  "Client picture" thumbnail → Dekhein / Download; "Files upload karein" modal mein bhi.

## WAVE 59 (2026-11-10) — Extra service ka auto remark saaf

- **Owner**: `Extra service "Document reissue + Board, QR code ibcc, Special Mofa": attestations
  Board, QR code ibcc, Special Mofa (reissue print ke baad)` — "bahot hi confusing".
- **Wajah**: `bookCaseService` do remark banata tha; auto service naam (jis mein attestations
  pehle se thin) phir attestation list dohrai jati; "(reissue print ke baad)" / "dobara / nayi"
  ka matlab wazeh nahi; reissue wale remark (target FILING) mein Rs bhi tha — filing ko paisa
  nahi dikhna chahiye (§N7).
- **Code**: `serviceRemark()` (case-services.ts) — EK remark, department lines tarteeb se
  (Filing → Printing → Attestation har ek ke saath dobara / nayi / pehle se baqi → Courier),
  admin lines (Musadiqa / custom), targets sirf jin ka kaam + ADMIN, Rs sirf admin-only remark
  mein; `autoServiceName` → "Attestation (A, B)"; services route notifications (filing /
  attestation) ke titles saaf. BR27.
- **DB**: migration `20261110120000_office_wave59` (sirf data, schema nahi): purane auto
  remarks ka text naye andaz mein (5 pattern; recipients / seen wahi), purana auto naam (hisson
  se bilkul barabar ho to) naye format mein. Idempotent (dobara chalane par sab UPDATE 0).
- **Verify**: tsc 0, lint 0, build exit 0. Local Postgres: w59-sim 23/23 (6 purane remark
  pattern + haath ka remark nahi chhua + recipients wahi; 4 naam soorten; naya booking: ek
  remark, Rs nahi, tarteeb 1-4, dobara / nayi, tasveer, targets ADMIN / FILING / PRINTING /
  ATTESTATION / COURIER, status WAITING_FOR_FILE; sirf musadiqa → admin-only + Rs).
- **Next step**: owner ki ijazat par live `npx prisma migrate deploy` (purane remarks / naam);
  phir live par naya extra service laga kar Remarks tab dekhein.
- **Live**: owner ki ijazat se `npx prisma migrate deploy` — `20261110120000_office_wave59`
  live par apply (purane auto remarks / naam naye andaz mein). Code push 9a770cd.

## WAVE 60 (2026-11-11) — Dates ka nizaam mazboot (chhuttiyan, mulk, tarteeb, khali dates)

- **Owner**: ek case ki attestation date 9 Nov (Pakistan chhutti) lagi; AI bot jo "online search"
  kar ke date check karta tha us ne ghalti ki — poora nizaam investigate kar ke mazboot karo.
  Tarteeb sakht: Board < UV / QR ibcc < Mofa < Saudi Embassy < Mofa Saudi (kai dafa toota).
  One-by-one attestations chunne par kai dafa date hi nahi lagti.
- **Tahqeeq (live, read-only `scripts/office-dates-audit.ts --date 2026-11-09`)**:
  - AF-2026-000028: 4 Nov extra service (reissue + Board, QR code ibcc, Special Mofa) — purana
    services route sab attestations ko EK hi din deta tha (tarteeb tooti); admin ne 16:24 par
    haath se QR code ibcc ko 09-11-2026 di — PATCH par koi chhutti / tarteeb check nahi tha.
    (Step ab DONE, completed 07-11 — system DONE nahi badalta; audit "DONE (khud nahi badlega)".)
  - AF-2026-000037: expected printing date 09-11-2026 — `working-day.ts` holiday TABLE dekhta hi
    nahi tha (sirf WorkingDayCache / AI); 3 Nov AI (8s timeout, reasoning model) fail →
    weekend-only andaza `FALLBACK working=true` 09-11-2026 hamesha ke liye cache. Set / bina set
    AI-first dates bhi WorkingDayCache FALLBACK par bharosa karti thin.
  - AI model internet search NAHI karta (callBotJson = sirf model ka ilm); AI cache mein 4 purani
    chhuttiyan "working" (2019 Eid ul Fitr / Adha, 2021 Milad).
  - Set engine ke zyada steps sirf holiday TABLE dekhte thay; bina set / extra service / set case
    ki extra attestation ki date after() + AI (90s) mein — function ka waqt khatam → date kabhi
    nahi; set case mein set se bahar ki attestation ki date kabhi nahi lagti thi; Medical / CPLS /
    APAC sets mein Special Mofa ki date kabhi nahi banti thi (pichla step baad mein compute hota tha);
    bina set ki sab attestations ko ek hi din (tarteeb + Mofa Saudi ko Pakistan ka din).
- **Code**:
  - `holiday-calendar.ts` (naya): built-in PK + SA chhuttiyan (fixed + Umm al-Qura Islamic, PK
    chand ke liye +2 din; Saudi sarkari Eid windows), `builtinHolidaysOfYear`.
  - `day-rules.ts` (naya): `DayResolver` — weekday rule → weekend → admin table → built-in →
    AI band din; MANUAL override; FALLBACK kabhi nahi; `firstOpen` (120 din).
  - `attestation-dates.ts` (naya): `attestationKind` (naam / stepKey), `KIND_INFO` (tier + mulk /
    sheher / din), `computeAttestationPlan` / `applyAttestationPlan` (advisory lock),
    `manualDateError`, `attestationDateProblems`.
  - `date-recheck.ts` (naya): `planCaseDates` (+ remark ATTESTATION / ADMIN jab purani date
    khiske), `researchCaseDates` (after() AI), `recheckOpenCaseDates`.
  - `date-engine.ts`: resolver + `work()` (formula floor + pichle qadam ke baad), Medical / CPLS
    pehle, 2019 pool pick yaad, pool dates bhi check, DONE nahi badalta, aakhir mein planner;
    AI-first loops / aiChooseMofaCity / scheduleNoSetAttestationDates hataye.
  - `ai-dates.ts`: sirf additive `researchClosures` (OfficeDateScan memo, 7 din rescan, fail par
    kuch cache nahi), aiVerdict / cachePakistanWindow hataye; pool research resolver se check.
  - `working-day.ts`: resolver; MANUAL override; koi cache nahi; source MANUAL | CALENDAR.
  - Routes: cases POST, attestations POST (foran; set step dobara → generateSetDates) / PATCH
    (manual validation + aage khiskao + `dateNotice`), services POST (replanIds), holidays
    POST / PATCH (+ `?builtin=YYYY`), working-day PUT → recheck; naye: `setup/recheck-dates`,
    `cron/office-dates` (vercel.json 01:10 UTC). maxDuration 300 (after() research).
  - UI: HolidayPanel (built-in list, "Sab dates check karein" + natija), WorkingDayPanel likhai,
    CaseAttestationsTab `dateNotice`.
  - `scripts/office-dates-audit.ts` (read-only; `--date YYYY-MM-DD`). BR28 + BR7.3a.
- **DB**: migration `20261111120000_office_wave60` — `OfficeDateScan` table; WorkingDayCache
  FALLBACK rows delete. Idempotent.
- **Verify**: tsc 0, lint 0, build exit 0. Local Postgres (holiday table KHALI): w60-sim 50/50
  (calendar, zehreeli AI cache, printing date, bina set tarteeb + mulk, one-by-one, manual
  validation, recheck + remark, admin closure → city / aage, set (ii) engine, set case extra,
  Medical Mofa, extra service, parallel plans, Saudi Eid). Dev server HTTP 23/23 (case create
  dates foran, one-by-one, manual 400 / dateNotice, built-in list, recheck button + permission,
  holiday add → khud aage, cron 401 / secret 200, working-day 9→10 Nov, extra service, pages).
  AI research path sirf "AI band" halat mein test (asal provider call nahi).
- **Next step**: owner ki ijazat par live migrate; phir Setup → Holidays → "Sab dates check
  karein" (AF-2026-000037 printing date 09→10 Nov); AF-2026-000028 QR (DONE, 09-11) admin chahe to
  Attestations tab se badle. CRON_SECRET Vercel env mein ho to roz ka cron chalega.
- **Live**: owner ki ijazat se `npx prisma migrate deploy` (wave60 — FALLBACK rows 0, OfficeDateScan
  bani) aur ek dafa `recheckOpenCaseDates` (system actor, AI ke baghair): 12 khule cases check,
  koi attestation date nahi badli, 22 expected printing dates dobara — AF-2026-000037 09→10 Nov.
  Audit ab: masle 0, printing band din par 0; sirf AF-2026-000028 QR code ibcc (DONE, 09-11,
  admin ne 4 Nov haath se di thi) — system DONE nahi badalta. Code push 560ba5e.

## WAVE 61 (2026-11-12) — Har date ka ONLINE check (Tavily khabrein + attached AI)

- **Owner**: 9 Nov kyun chhutti thi (Iqbal Day — jawab diya); har date jo pehle se tay nahi us par
  attached AI online data se check kare ke chhutti ka elaan to nahi hua (khaas kar Islamabad);
  20 din se aage ki date par faisla nahi; waqt / AI credits ki parwah nahi, galti nahi; admin ki
  date working day na ho to qareeb tareen working day.
- **Tahqeeq**: live AI = deepseek / deepseek-v4-pro — API mein internet search nahi. Google News
  RSS chalta hai magar shart "personal, non-commercial" (istemal nahi kiya). GDELT (muft, khula)
  chalta hai magar baar baar 429 limit (20s ruk kar bhi). Owner se poocha → **Tavily key +
  DeepSeek** chuna.
- **Code**:
  - `day-news.ts` (naya): Tavily search (Bearer key; topic news, advanced; start/end date na
    chale to `days`, phir general; 401/403 / 429/432/433 saaf error; `TAVILY_API_URL` sirf test
    ke liye), scope-wise queries (English + Urdu), GDELT fallback (5.5s qatar, 2 koshish), article
    text helper; `onlineEvidence`, `tavilyKey` (DB `OfficeDateConfig` ya env TAVILY_API_KEY).
  - `ai-dates.ts`: `aiCheckDays` (khabrein + scope + dates → har date closed / reason / saboot
    numbers; har date ka jawab lazmi), `dateAiAvailable`; W60 window-scan (researchClosures /
    OfficeDateScan) hataya.
  - `date-verify.ts` (naya): `analyze` (TENTATIVE > 20 din, CLOSED, PENDING / OFFLINE / VERIFIED;
    taazgi 20h online / 3h offline / guzra din ek dafa; admin ka khula override = PAKISTAN skip;
    Special Mofa = Pakistan + chuni city), `runChecks` (DayChecker injectable; OfficeDayCheck +
    HolidayClosure "AI: … (online)"), `verifyCaseDates` (lease `Case.datesCheckingUntil`, 6 rounds:
    band → planCaseDates + remark → nayi dates ka check), `verifyAllOpenDates` (cron: attestations +
    printing dates), `attestationDateChecks` (UI).
  - `attestation-dates.ts`: `nearestAllowedDate` (manualDateError ki jagah).
  - `date-recheck.ts`: research hataya (verify alag).
  - Routes: cases POST / attestations POST + PATCH (qareeb tareen + dateNotice + after verify) /
    services / set / generate-dates / payments (2) → after `safeVerifyCaseDates`; naye
    `cases/[id]/verify-dates` (POST, 300s), `setup/date-ai` (GET halat / PUT key / POST test);
    recheck-dates + cron → `verifyAllOpenDates`.
  - case-detail: attestations par `dateCheck` (full + department limited). UI: `DateCheckBadge`,
    CaseAttestationsTab (badge + khud verify-dates bulana, 4 dafa, banner), DeptCaseView badge,
    Setup `DateAiPanel` (AI / Tavily halat, key save / test / hatayein, 7 din ke checks).
- **DB**: migration `20261112120000_office_wave61` — OfficeDateScan drop; OfficeDayCheck,
  OfficeDateConfig; Case.datesCheckingUntil.
- **Verify**: tsc 0, lint 0, build exit 0. Local: w61-sim 33/33 (plan + PENDING, Islamabad achanak
  band → QR / Mofa / Embassy / Mofa Saudi tarteeb se aage + remark + closure row + sab VERIFIED,
  taaza check par AI nahi, 21h baad dobara, TENTATIVE par AI nahi, AI fail → kuch nahi likha,
  OFFLINE + 3h, lease busy, manual qareeb tareen 5 soorten, cron Pakistan band → kai case,
  Tavily parse / fallback / ghalat key — nakli local Tavily server); w60-sim 50/50 (manual hisse
  nayi soorat mein). Dev server HTTP 16/17 (1 test-data artifact: pehle ke checks share hue):
  case → dateCheck, verify-dates (AI band → jaldi), booking / 404, manual 9 Nov → 10 Nov notice,
  date-ai GET / PUT / masked / test / permission, cron, recheck, pages. Asal DeepSeek + asal
  Tavily call test nahi hue (key nahi) — live par owner Tavily key daal kar "Test" dabaye.
- **Next step**: owner ki ijazat par live migrate; owner tavily.com se key le kar Setup → "Dates
  ka online check" mein save + Test (save hote hi aane wali dates ka check shuru).
- **Owner ki shart (push se pehle)**: AI credits / koi aur masla ho to purana nizaam chale.
  Jaanch: dates hamesha W60 ke deterministic qaide se request ke andar lagti hain; AI sirf
  after() / cron / page mein izafi. Kamzoriyan theek kin: (1) cron ab PEHLE `recheckOpenCaseDates`
  phir bache waqt (270s − guzra) mein AI; (2) har scope check par 150s had, khabron par 60s
  (`withTimeout`), naya round tabhi jab poora aa sake; (3) GDELT 1 koshish, 20s; (4) case page par
  AI fail → peela note + polling band. w61-sim ab 42/42 (I0–I7: credits khatam error, atka AI 2s
  had, AI band → foran null bina internet, cron jaisa: purani jaanch ne admin chhutti se date aage
  ki jabke AI atka tha, tarteeb theek, status "check baqi"; H4 Tavily credits khatam). w60-sim 50/50.
  tsc 0, lint 0, build 0.
- **Live**: owner ki seedhi ijazat ("haan, live migration chalao aur push karo") se `npx prisma
  migrate deploy` (wave61) phir push ebb5710. Live audit (read-only): 12 khule cases, masle 0,
  printing band din par 0. Tavily key abhi nahi — owner Setup → "Dates ka online check" mein
  daale + Test; tab tak AI GDELT / apne ilm se (ya check baqi), dates purane qaide se.

## WAVE 62 (2026-11-11) — Notifications sirf mutaliqa users ko

- **Owner**: tamam users ko ek doosre ke notifications dikh rahe hain — har user ko sirf us ke
  mutaliqa notifications.
- **Tahqeeq**: bell / list route (`/api/office/notifications`) aur mark-read hamesha `userId =
  session` — sahi; client par koi cache nahi. Masla BHEJNE mein: naya read-only
  `scripts/office-notifications-audit.ts` (live, 14 din, 303 notifications): remark ki
  notification `notifyRole("booking_office")` se HAR office ke booking users ko jati thi (17
  doosre office ke case ki, remark ki text samait — AF-2026-000037 / 39 / 42); baqi types mein
  doosre office ko 0. Saath mein: kaam karne wala khud apne kaam ki notification paata tha; files
  route `notifyRole("atta")` — ye role hai hi nahi (attestation dept ko kuch nahi); live attestation
  dept user role "attestation" par hai jabke status / DONE notifications sirf "attestation_dept" ko.
- **Code**: `remark-inbox.ts` `notifyRemarkRecipients` (inbox ka qaida: BOOKING sirf case ke office
  / read-all, departments role + permission, ADMIN, likhne wala nahi) — remarks route isi par;
  `notifications.ts` `exclude` field + `notifyCourierStage(…, actorId)` + `rolesFor`
  (attestation_dept / atta → attestation_dept + attestation); 21 office routes mein 44 notify calls
  par `exclude: session.adminId` (script, diff dekha). BR30.
- **DB**: koi migration nahi.
- **Verify**: tsc 0, lint 0, build 0. Local dev server HTTP 9/9: attestation → BOOKING+ADMIN = sirf
  isi office ke a1,a2 + admin (doosra office nahi, likhne wala nahi); admin → FILING+ATTESTATION =
  filer, attestation user, doosre office ka filing-permission user (admin khud nahi); booking →
  ATTESTATION+ADMIN; filing → BOOKING = sirf apna office; admin status → sirf case creator (admin
  khud nahi); PRINTED → "attestation" role tak; notifyRole("atta") → attestation dept; har bell
  sirf apni.
- **Next step**: purani (pehle ki) ghalat notifications DB mein hain — owner kahe to unhein hataya
  ja sakta hai (abhi nahi chhuya). Live par: ek office se remark booking ko bhej kar doosre office
  ke user se bell check.

## WAVE 63 (2026-11-13) — Set (v) bhi dim, date badge se waqt hataya

- **Owner**: Roll Number wale cases mein (i) Board + UV ibcc + Special Mofa + Saudi Embassy + Mofa
  Saudi dim hota hai magar Board + UV ibcc dikhta rehta hai — usi formula se ye bhi dim ho.
  Attestation dates ke neeche "AI" aur AI ke check ka waqt / tareekh dikhta hai — confusion, na
  dikhe.
- **Wajah**: `isSetDimmed` sirf naam mein "(i)" dekhta tha; N5 "(i)/(v)" kehta hai. Badge (W61)
  `checkedAt` dikhata tha.
- **Code**: rnumber.ts `isSetDimmed(category, roll, set)` — steps signature (BOARD+UV_IBCC+
  SPECIAL_MOFA+SAUDI_EMBASSY+MOFA_SAUDI ya BOARD+UV_IBCC, MOFA_SAUD bhi), fallback naam "(i)"/"(v)";
  callers (set route, setup/sets) poora set dete hain. DateCheckBadge: waqt / tareekh hata, saaf
  labels. BR31.
- **DB**: koi migration nahi.
- **Verify**: tsc 0, lint 0, build 0; w63-dim 14/14 (7 seed sets suffix 25, renamed full set,
  suffix 21 / 30, doosri category, bina steps naam).

## WAVE 64 (2026-11-15) — Cases list: Last activity + tarteeb

- **Owner**: cases list mein jahan expected printing date hai wahan last activity aur us ki date;
  tarteeb latest activity wala case upar; purane aur naye sab cases par; commit + push.
- **Code**: schema `Case.lastActivityAt` (default now, index) / `lastActivityAction` /
  `lastActivityDetail`; naya `case-activity.ts` (`caseActivityLabel` — action → Roman Urdu label +
  money flag; `caseActivityView`; `touchCaseActivity` — case id: entity Case / after-before caseId /
  Payment / DiscountRequest / BonusRequest / DeptExpenseRequest; activity nahi: case.read,
  client.error, case.remark.done, upload failed/fallback, dates.recheck, case.delete*);
  `logOfficeAction` har audit ke baad `touchCaseActivity` (BR9 — koi route nahi chhootta). Cases
  list GET `orderBy lastActivityAt desc, createdAt desc` (pehle isUrgent + createdAt); rows
  `lastActivity {label, at}` (dept worker / filing / slim rows: paise wala kaam "Update"; raw
  action fields row se hataye). UI `LastActivity` component — cases list "Print / Last activity"
  column aur department printing queue (Expected ki jagah). BR32.
- **DB**: migration `20261115120000_office_wave64` — 3 columns; OfficeAuditLog se purane cases
  ka backfill (DISTINCT ON case, aakhri asal activity; sirf purane / khali par — idempotent);
  history na ho to createdAt; phir DEFAULT + NOT NULL + index.
- **Verify**: tsc 0, lint 0, build 0. Local (test DB khali mili — data khud banaya): backfill 4/4
  (status history, Payment row se case, sirf case.read = activity nahi, bina history = createdAt);
  dev server HTTP 12/12 (tarteeb c2,c1,c4,c3; labels; remark → case upar; case kholna tarteeb nahi
  badalta; printing worker ko payment "Update"; filing rows; page 200).
- **Live**: owner ki seedhi ijazat ("migration b chalao aur push and commit b kero") se `npx prisma
  migrate deploy` (wave64) phir push 0c8292f. Live read-only check: 38 cases, sab ki activity audit
  history se bhari; list ab aakhri activity se (upar: AF-2026-000028 / 038 "Kharcha", 043
  "Attestation complete", 044 "File upload (Filing)").

## WAVE 65 (2026-11-28) — 1Y BBTE / 2Y BBTE ke baqi Sets of Attestations

- **Owner**: 1Y BBTE aur 2Y BBTE mein Board + navttc, Board + navttc + mofa, Board ke sets nahi;
  2Y BBTE mein izafi Board + ibcc + mofa, Board + ibcc. Dates ka formula wahi jo system mein hai.
- **Tahqeeq (live, read-only)**: dono par sirf (i) / (ii) (W43). 1Y BBTE 2 cases, 2Y BBTE 1 case —
  teeno bina set: AF-2026-000052 (1Y) par one-by-one Board + generic "Navttc", AF-2026-000050 (2Y)
  par Board (DONE) + QR code ibcc. Navttc / ibcc ke do do formulas hain — owner se poocha:
  **Navttc = Back aur Current DONO**, **2Y ka ibcc = sirf QR code ibcc**.
- **Code**: `category-sets.ts` — `SET_STEP_LABELS`, `categorySetName`, `addCategorySets`
  (idempotent: same steps (isi tarteeb) wala set — naam kuch bhi, band bhi — skip; usi naam ka set
  doosre steps ke saath → error; ghalat stepKey → error). Naya `scripts/office-bbte-sets.ts`
  (dry run default, `--apply` ek transaction (timeout 120s — live 5s default par rollback hua
  tha) + audit `category.sets.add`, actor "system-w65-sets"). Seed "1-2 Y BBTE" ab 7 sets (ROMAN
  ix tak). Date engine / routes / UI mein koi tabdeeli nahi. BR33, N5.
- **DB**: koi migration nahi (sirf rows).
- **Verify**: tsc 0, lint 0. Local Postgres (scratchpad, port 55465 — 55432 par purani session ka
  server chal raha tha, chheda nahi; SSL self-signed): w65-sim 49/49 — dry run kuch nahi likhta,
  apply 1Y 7 / 2Y 9 (naam, tarteeb, labels = AttestationType), dobara apply = 0 naye + audit sirf
  pehli dafa, band same-steps set skip, ghalat key error; har naya set × Roll ...20 (2021) aur
  ...45 (2019 pool) = DAE 3Y BBTE ke usi set ki bilkul same dates (Back Navttc = UV, Current Navttc
  = QR), formula values (payment 7 Dec 2026: Board 14 Dec, Navttc / QR 16 Dec, Mofa 17 Dec; Back:
  2021-12-07 / 2021-12-10, Mofa 14 Dec), Board number + Mofa city note; 1Y / 2Y par roll ...25 koi
  set dim nahi.
- **Live**: owner ki request par `npx tsx scripts/office-bbte-sets.ts --apply` — 1Y BBTE 2 → 7 sets
  ((iii)–(vii)), 2Y BBTE 2 → 9 sets ((iii)–(ix)), 2 audit rows. Setup cache 60s mein taaza.
- **Next step**: owner Setup → department commission form mein naye sets ki attestation raqam
  lagaye (abhi 0; (i)/(ii) par 500, DAE (iii)/(iv) par 100). AF-2026-000052 / 000050 abhi bina set —
  booking office chahe to set chune (000050 ka Board DONE hai; set engine DONE date nahi badalta).

## NOTE (2026-11-29) — git history wideph ke naam par

- **Owner**: commit / push ghalat account se hua (W65 AQSANDHU commit, wideph push); tamam pichle
  commits aur push **wideph** se hon.
- **Kiya**: poori `main` history (139 commits) ka author + committer `wideph
  <207785200+wideph@users.noreply.github.com>` (`git filter-branch --env-filter`); har commit ka
  tree, message, author / committer date bilkul wahi (tasdeeq: har commit ka tree same). Force push
  `--force-with-lease` wideph account se: cec3944 → cbda2f4. Purani history local backup ref
  `refs/backup/main-before-wideph` mein.
- **Is log mein pehle ke SHA** (maslan "push 0c8292f", "fe0de01") purani history ke hain — naya
  commit usi message se `git log --grep` se milta hai.
- **Aage**: repo-local git config — `user.name wideph`, `user.email
  207785200+wideph@users.noreply.github.com`, `credential.https://github.com.username wideph`
  (Credential Manager mein kai GitHub accounts hain; warna bazoq / wideph6 par 403). Global config
  (AQSANDHU) nahi chheda.

## WAVE 66 (2026-12-02) — Payment ke baad set sirf admin + extra service ka admin remark

- **Owner**: case ki first payment receive ho jaye to booking office set of attestation add / change
  na kar sake, sirf admin; koshish par warning "payment receive ke baad set of attestation sirf admin
  change kar sakta hai, aap sirf extra service book kar sakte hain". Booking office extra service book
  kare to admin ko remark: is booking office ne is case ke liye ye extra service book ki aur itni
  amount set ki.
- **Code**: naya `attestation-lock.ts` (`isAttestationListLocked` — role admin nahi + case par koi
  RECEIVED payment); `labels.ts` `ATTESTATION_LOCK_MESSAGE`. Guards: `cases/[id]/set` POST + DELETE,
  `cases/[id]/attestations` POST + DELETE → 403 + message. `CaseAttestationsTab`: `LockNotice` (amber
  patti + ExtraServiceModal), set / add / remove par warning toast. `case-services.ts`:
  `serviceBookedBy` + `serviceRemark({ serviceName, bookedBy })` → `adminText`; `bookCaseService`
  admin-only remark banata hai (musadiqa / custom-only par usi ek remark mein); `bookedBy` result
  mein → services route admin notification title. BR34.
- **Faisle**: "sirf admin" = `role === "admin"` (cashier bhi nahi). Attestations ki list ka add /
  remove bhi lock mein (warna extra service ke bina attestation barhayi ja sakti thi). Category edit
  ko nahi chheda.
- **DB**: koi migration nahi.
- **Verify**: tsc 0, lint 0. serviceRemark unit 15/15. Local throwaway Postgres (scratchpad, port
  55466, sab migrations) + dev server 3166: payment se pehle booking set select / badal / attestation
  add / remove = 200; RECEIVED ke baad booking set POST / DELETE, attestation POST / DELETE = 403 +
  wahi warning, DB mein kuch nahi badla; admin set badal / attestation remove = 200; booking extra
  service → [ADMIN,ATTESTATION] remark bina Rs + [ADMIN] `Booking office "Lahore Office" (Ali) ne is
  case ke liye extra service "Attestation (Board)" book ki hai — amount Rs 2,500 set ki hai.`;
  musadiqa-only → ek hi ADMIN remark (office + Rs); admin ki service → sirf purana ek remark; admin
  notification "… Booking office "Lahore Office" (Ali) ne extra service … book ki (Rs 2,500)";
  payment BOGUS → lock khul gaya (200). (Test ke 2 apne expectation ghalat thay — admin add par 400
  "pehle se add hai" aur notification query — dono hath se tasdeeq.)
- **Next step**: live par deploy ke baad booking office user se: received payment wale case par set
  badalne ki koshish → warning; extra service → admin Remarks inbox.

## WAVE 67 (2026-12-04) — Manual courier kharcha + payment request force accept

- **Owner**: (1) admin manual courier kharcha daal sake, bina case, wajah ke saath; system se bahar
  wale cases ka courier — admin profit se minus, kisi office par nahi; chahe to case chune (ek case ka
  dobara courier) → us case ke kharche mein courier + Bykea dobara, booking office ke share se pehle
  wale formula se. Har dafa do kharche: courier → courier user ka Courier kharcha, Bykea → us ka Other
  expenses. (2) Admin apni bheji payment request force accept kar sake; log mein nazar aaye.
- **Code**: `dept-expenses.ts` — `DEPT_COURIER` / `DEPT_BYKEA` categories, `companyExpenseBucket`
  (totals + lists), `isForcedDeptPayout`. Naya `manual-courier-expense.ts` (`courierDeptUsers`,
  `addManualCourierExpense` — ek transaction, case par `syncCommissionExpenseDeductions`) + route
  `dept-expenses/manual` (GET users / ?q= cases, POST; sirf role admin; after: audit, syncProfitShare,
  notification). Force accept: `dept-payouts/[id]` + `payouts/[id]` (non-receiver admin = forced →
  ledger remarks, audit action, receiver notification); list APIs + `dept-expenses` requests par
  `forced`. UI: `ManualCourierExpenseModal` (user, Courier / Bykea, date, wajah, case search, asar ka
  khulasa), `DeptExpenses` (button + `isSuperAdmin`), `DeptRequestList` (`canForce` → "Force accept"
  + confirm; chip), `DeptExpensesDrawer`, `PendingPayouts` (Force accept), `MemberFinanceView` chip.
  BR35.
- **DB**: koi migration nahi (CompanyExpense.category text hai).
- **Verify**: tsc 0, lint 0. Local throwaway Postgres (scratchpad, port 55466) + dev server 3167:
  42 checks — GET users / ?q / 403; POST validation (raqam, wajah, ghair-courier user, booking / courier
  user 403); bina case → DEPT_COURIER 300 + DEPT_BYKEA 200, courier +300 / other +200, lists, user ka
  apna view; case ke saath → CaseExpense COURIER 400 + BYKEA 100 (paidBy courier), case detail, audit,
  notification, Last activity; force accept dept (403 non-admin, forced true admin + Mera account, paid
  +250), commission force → ledger `commission — Force accept (admin: Super)`, user ka apna accept
  forced false; member payout force → ledger `Payout force accept (admin: Super) — Easypaisa`, member
  view forced, audit actions, notifications; manual row delete → hisaab se nikla. (Commission wala
  check pehli dafa 500: `getOfficeDirectory` ka `.next/cache` mein pichle run ka office id — test mahol;
  courier ko local office ki DEPT_COMMISSION row de kar dobara: 200 + sahi ledger / audit /
  notification.)
- **Next step**: live par admin Finance → Department kharche → "Manual courier kharcha" se ek entry +
  kisi pending request par "Force accept" check kare.

## NOTE (2026-12-07) — AW-K repo par wahi code + auto migration

- **Owner**: `wideph/AW-K` repo par bhi yahi code; ho sake to migration auto chale.
- **Tahqeeq**: AW-K (private) ki `main` = purani alfarooq history (15 Jul 2026 tak, 51 commits,
  96c030b — poori ki poori `refs/backup/main-before-wideph` mein maujood, kuch unique nahi); 29 Nov
  ki wideph history rewrite ki wajah se common history nahi → force push lazmi. Owner ne kaha "local
  aur is repo ka code same kar do".
- **Code**: `scripts/vercel-build.cjs` (vercel.json buildCommand): `AUTO_MIGRATE=1` ya (AW-K repo +
  VERCEL_ENV production, `AUTO_MIGRATE≠0`) → pehle `prisma migrate deploy` (DATABASE_URL + DIRECT_URL
  lazmi, warna saaf paigham ke saath build fail); phir `prisma generate` + `next build` (pehle jaisa).
  alfarooq par default band. `.env.example` + CLAUDE.md mein qaida.
- **Verify**: gating 7 soorten (alfarooq prod band, AW-K prod chalu, AW-K preview band, AUTO_MIGRATE=0
  band, AUTO_MIGRATE=1 chalu, local band, bina DIRECT_URL → exit 1). Poora build AW-K prod ban kar
  KHALI local DB par: 32 migrations lagi + generate + next build exit 0; dobara migrate = "No pending".
  lint 0.
- **Push**: origin main, phir AW-K `main` force-with-lease (96c030b → naya). AW-K ke Vercel project
  mein DATABASE_URL + DIRECT_URL hone chahiye (warna build rukega, purani site chalti rahegi).

## NOTE (2026-12-07) — AW-K deployment fail (P3005) + Supabase SQL editor ki ek file

- **Owner**: AW-K ki database deployment fail, aur bhi errors — theek karo; batao Supabase SQL editor
  mein kaun si migrations chalani hain.
- **Wajah (sab se mumkin)**: README ke mutabiq AW-K ka database `supabase/migrations/001…` SQL se bana
  tha → `_prisma_migrations` nahi → auto `prisma migrate deploy` = **P3005** (schema khali nahi) → build
  fail (local par bilkul yehi reproduce hua). Vercel logs hamare paas nahi — owner se log manga.
- **Code**: `scripts/build-manual-migration-sql.cjs` (`npm run db:manual-sql`, `--check`) →
  `prisma/manual/all-migrations.sql`: tamam 32 migrations EK transaction; har migration DO block mein —
  `_prisma_migrations` mein lagi hui darj ho to skip, warna EXECUTE + Prisma jaisi row (sha256 checksum,
  LF content = Vercel wala); fail / adhuri row → rolled_back; init → IF NOT EXISTS + FK guard; aakhir
  mein natija SELECT. `vercel-build.cjs`: migrate output parh kar P3005 / P3009 / P3018 / P1001… ka Roman
  Urdu hal; DIRECT_URL na ho to Supabase pooler 6543 wale DATABASE_URL se 5432 URL. README (purani
  001 / 003 SQL ki jagah ye file), 00_README rule 6, CLAUDE.md.
- **Verify** (local Postgres 18, scratchpad, port 55466): khali DB → 32 lagi, `migrate deploy` = No
  pending, schema dump Prisma wale DB jaisa hubahu; purana supabase 001+003 + 2 July migrations baghair
  record + data → 32 lagi, data salamat, farq sirf 2 `updatedAt` default; Prisma se 7 purani +
  office_module ki fail row (P3009 reproduce) → 7 skip, fail row rolled back, 25 lagi, deploy No
  pending; pura migrated office_test → 32 skip, kuch nahi badla; ek hi simple query (SQL editor jaisa)
  2 dafa → theek. Build script: P3005 / P1001 hal, 6543→5432 derive, alfarooq band. tsc 0, lint 0.
- **Next step**: owner AW-K ke Supabase SQL editor mein `prisma/manual/all-migrations.sql` chalaye →
  natija 32 "lagi hui" → Vercel Redeploy. Phir bhi error ho to Vercel build log / screenshot se aage.

## NOTE (2026-12-08) — AW-K wali tabdeeliyan alfarooq se WAPAS (owner)

- **Owner**: alfarooq aur AW-K **do alag projects** hain; AW-K ke liye ki gayi tabdeeliyon se alfarooq
  par bhi error aaya — alfarooq se reverse karo.
- **Kiya**: `git revert` e07176a (AW-K auto migration: `scripts/vercel-build.cjs`, vercel.json
  buildCommand, `.env.example` AUTO_MIGRATE, CLAUDE.md AW-K hissa) + 654c43d (`prisma/manual/
  all-migrations.sql`, `scripts/build-manual-migration-sql.cjs`, `db:manual-sql`, README / 00_README /
  CLAUDE.md). Code ab bilkul W67 (c23d845) jaisa; vercel.json phir `prisma generate && next build`.
  Ye log append-only hai, is liye upar ke do NOTE rehne diye — woh ab alfarooq par lagu NAHI.
- **Qaida**: AW-K ka koi kaam alfarooq repo / project mein nahi; alfarooq ka code AW-K par sirf owner ki
  seedhi hidayat se. AW-K repo ko is revert mein nahi chhuwa.
- **Next step**: alfarooq Vercel par naya deploy (revert commit) kamyab ho — owner check kare.

## WAVE 68 (2026-12-23) — Cases search case ki har tafseel mein

- **Owner**: cases search mein technology ya case ki koi aur tafseel likhein to bhi case mile — address ka koi hissa
  likhein to woh case jis mein woh address ho; isi tarah technology aur baqi tafseel. List mein wahi cheezen rahein.
- **Code**: naya `src/lib/office/case-search.ts` — `caseSearchWhere(q, session)`: har lafz alag (max 6, 120 huroof),
  har lafz kisi bhi khane mein (AND of ORs). Khane: case #, naam, Roll, Reg, online verification, custom label, notes,
  phone, category (program / technology), set, services (naam / apna naam / remarks), attestation ki jagah; aur
  `caseSearchScope` ke mutabiq: courier / board attestation number, phone ka label, attestation notes (filing ke
  ilawa), address + label (filing nahi; department worker sirf courier permission ke saath), agreed amount ke remarks
  (sirf raqam dekhne wale), booking office ka naam (filing nahi). Remarks (baat cheet) search mein nahi — un ke dekhne
  ke qaide alag (W62). `api/office/cases` GET purane `where.OR` ki jagah isi se (`where.AND` mein, dept queue ke filter
  ke saath); admin ka manual courier kharcha wala case picker (`dept-expenses/manual` GET ?q) bhi isi se.
  `office/cases/page.tsx`: placeholder "Case #, naam, Roll / Reg, phone, address, technology, notes…" + title.
  List ke kalam / tarteeb wahi.
- **DB**: koi migration nahi.
- **Verify**: tsc 0. Local Postgres (scratchpad, port 55467, migrations wala test DB) par 28 checks — admin: address
  (do lafz), office, category = technology, set, attestation, notes, service naam / remarks, courier / board / online
  number, label, agreed remarks, phone label, phone, naam ke beech ke lafz, Roll / Reg, attestation notes; do khanon ke
  lafz → mila, ek lafz kahin nahi → nahi; doosra case nahi; filing: technology / notes / set haan, address / office /
  raqam remarks / courier number nahi; printing worker: address / raqam nahi, courier number haan; courier worker:
  address haan, raqam nahi. (`test-office.ts` nahi chalaya — chalte server + asal admin login + `.env` ka DB chahiye.)
- **Next step**: live par cases page mein kisi case ke address ka ek hissa / technology (category) likh kar search karein.
