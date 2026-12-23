# 04 — Roadmap

Legend: `[ ]` todo · `[~]` in progress · `[x]` done. Work strictly top-to-bottom
inside a phase; phases can overlap only where noted. Update the checkbox and write
to `05_AGENT_LOG.md` when you finish or stop.

## Phase 0 — Foundation (schema, auth, storage)

- [x] P0.1 Add deps: `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner` (`package.json`).
- [x] P0.2 `.env.example`: add R2 variables (see `00_README.md`).
- [x] P0.3 `prisma/schema.prisma`: add all models from `02_ARCHITECTURE.md` §5 + `Admin.bookingOfficeId` + `CaseCounter`.
- [x] P0.4 `prisma/migrations/20261001120000_office_module/migration.sql` (idempotent SQL, FKs in DO block).
- [x] P0.5 `npx prisma validate && npx prisma generate` pass.
- [x] P0.6 `src/lib/auth.ts`: add office permissions to `ADMIN_PERMISSIONS`; add `bookingOfficeId` to `AdminSession`; `getFreshAdminSession` selects it; `login/route.ts` puts it in JWT.
- [x] P0.7 `src/lib/office/permissions.ts`: `OFFICE_ROLES`, `ROLE_PRESETS`, `isOfficeRole()`, `OFFICE_PERMISSION_GROUPS` (for UI).
- [x] P0.8 `src/lib/office/r2.ts` (upload/delete/signed url) + `src/lib/office/audit.ts` + `money.ts` + `serializers.ts` + `case-numbers.ts`.
- [x] P0.9 `src/app/api/admin/users/route.ts`: accept `role` (admin-only can set office roles) + `bookingOfficeId`; validate booking_office needs an office; auto-create/link `BookingOfficeMember` for booking_office users.
- [x] P0.10 `SubAdminPanel.tsx`: role dropdown, booking office dropdown, office permission checkboxes grouped; preset button fills permissions.
- [x] P0.11 `AdminNav.tsx`: add "Office" item (visible if any office permission) + type union updated. Login redirect: office roles → `/office`.
- [x] P0.12 `npm run typecheck` green.

## Phase 1 — Setup (super admin configuration)

- [x] P1.1 API `setup/booking-offices` CRUD (+ members, + commissions per category).
- [x] P1.2 API `setup/categories` CRUD, `setup/attestation-types` CRUD.
- [x] P1.3 `OfficePageFrame.tsx` + `OfficeNav.tsx` (role-aware items, reuse admin styling).
- [x] P1.4 `/office/setup` page with panels: Booking Offices (type, members with %, commissions grid), Categories, Attestation Types, Working-day overrides.
- [x] P1.5 Seed helper `scripts/seed-office-defaults.ts` (a few categories + attestation types) — optional, idempotent.

## Phase 2 — Cases (booking office)

- [x] P2.1 `case-access.ts` scoping helper.
- [x] P2.2 API cases list/create/detail/update; contacts; addresses; attestations add/remove.
- [x] P2.3 `/office/cases` list with filters (status, office, search by name/roll/reg/case no.), expected printing date column.
- [x] P2.4 `/office/cases/[id]` detail page skeleton: header, info, contacts/addresses editors, required attestations editor.
- [x] P2.5 `/office/cases/new` (or modal) create form with category, roll/reg, agreed amount, attestations, first contact/address.

## Phase 3 — Payments (booking office submit, cashier verify)

- [x] P3.1 API payments create with slip upload to R2; list queue; slip signed URL route.
- [x] P3.2 API payment verify (status/date/amount) → calls `recomputeCaseFinancials` + working-day update; returns `needsExtraDecision`.
- [x] P3.3 `commission.ts`: `recomputeCaseFinancials()` per BR3.5/3.6; `remaining` API (BR2).
- [x] P3.4 `working-day.ts` per BR7 (AI + cache + fallback) + `working-day` API.
- [x] P3.5 UI: payment form on case page (booking office), slip viewer, cashier queue `/office/payments`, verify buttons, date/amount edit, remaining accept/edit, **ExtraAmountPopup**.
- [x] P3.6 Commission reduce UI (cashier/super admin) with reason.

## Phase 4 — Attestation office

- [x] P4.1 API `cases/[id]/status` + attestation status/date PATCH with forward-only auto transitions.
- [x] P4.2 UI: attestation dashboard view on `/office/cases` (columns: printed?, each attestation status/date), inline status changes on detail page.

## Phase 5 — Ledger, payouts, profit share, salaries, expenses

- [x] P5.1 API ledger list (office/member filters, balances) + payout POST.
- [x] P5.2 `profit-share.ts` finalize/re-finalize + API.
- [x] P5.3 API case expenses, company expenses, salaries.
- [x] P5.4 UI `/office/ledger`: office selector, balance cards, entries table, payout form; profit finalize button on case page (type 2); expenses editors; salaries panel.

## Phase 6 — Finance (super admin)

- [x] P6.1 API `finance` per BR6 (range presets, per-day series, per-office breakdown, liabilities).
- [x] P6.2 UI `/office/finance` with preset buttons, custom range, summary cards, table.

## Phase 7 — Hardening

- [x] P7.1 Audit log viewer on case detail (super admin).
- [x] P7.2 `scripts/test-office.ts` smoke test (login as each role, create case, submit/verify payment, check ledger, finance).
- [x] P7.3 README section "Office module" + R2 bucket setup steps.
- [x] P7.4 `npm run verify` green; final log entry.

## Post-launch fixes

- [x] W26 Printing/attestation proof upload: multi-file + video via direct R2 upload (Vercel 4.5 MB limit), stable file links, viewer fallbacks.
- [x] W27 Printing queue: "Printed proof upload karein" inline modal (detail page par navigate nahi).
- [x] W28 Speed: functions sin1 (vercel.json), Prisma pg adapter + relationJoins, fazool/duplicate API calls khatam, course page ISR.
- [x] W29 Payments list: student naam, Roll/Reg, agreed amount, is payment se pehle/baad baqi.
- [x] W30 Dept commissions: courier kind, per-user rates har jagah (setup + Admins), set-wise attestation, 0 default; auto courier stage (address → slip → delivered); dual-dept skip-FINAL.
- [x] W31 Dept commission simple form: printing per category, attestation per set, courier one amount.
- [x] W32 Remarks tab (per-user Done), wajah ke saath attestation complete (printing/attestation/courier), bina-set auto complete + courier stage, bina-set attestation dates (AI working day).
- [x] W33 Navbar side scroll: admin/office nav ke saare options scroll se pohnch mein (safe centering, ‹ › buttons, mouse wheel, active tab nazar mein).
- [x] W34 Case detail origin tab: navbar mein wahi tab, back/delete wapsi wahin, dept ka kaam mukammal hone par khud wapsi (banner, "Yahin rahein").
- [x] W35 Cases queues: har status/dept queue par count (final payment pending, address, delivery, delivered, musadiqa…); super admin unread (navbar Cases count, Read / Read all, queue badle to phir unread).
- [x] W36 Dept worker (printing/attestation/courier): koi raqam nahi (API + UI), Payments/History tabs nahi, case detail ek hi page par sections.
- [x] W37 Dept upload error: R2 403/CORS par server raasta, bari photo browser mein chhoti, bari PDF/video par saaf CORS paigham, upload masle audit log mein (upload-reports).
- [x] W38 "Application error" crash: admin/office par Chrome auto-translate band (notranslate meta + translate="no"), crash par "Dobara load karein" page + client.error audit, stale deploy chunk par ek dafa auto reload.
- [x] W39 Auto "Printed" band (F22.5 bridge hata; printing se pehle dept attestation kaam case aage nahi le jata); auto-printed 000017/000018 wapas WAITING_FOR_PRINTING, 000023 ka printed flag saaf.
- [x] W40 PROFIT_SHARE office profit = received − office − case − department − other expenses, admin + members % ke mutabiq (dept commission pool se minus, har paisay wale badlaav par syncProfitShare, purane records repair); office-scoped modal + member card mein formula; aakhri printing file delete → printing commission khatam (+ PRINTED → WAITING_FOR_PRINTING); AF-2026-000031 repair; CORS ke baghair 10 MB tak upload (tukdon mein).
- [x] W41 Tamam offices ka finance audit (payment-change fault sirf PROFIT_SHARE mein tha — W40 se band), W40 live repair (000031 + Haroon shares), audit script `scripts/office-finance-audit.cjs`: 0 issues.
- [x] W42 Medical Bmfq 2Y par 1Y ke 3 Sets of Attestations (same steps → same dates); Setup mein "Sets copy karein" + har category ke sets count.
- [x] W43 2Y BBTE par 1Y BBTE ke 2 Sets of Attestations (same steps → same dates).
- [x] W44 Commission dobara admin ke faisle se (status wapas par har dafa sawal; partner pool se bhi), custom case label (detail + list + queues), payments / finance "Case detail" + tab wapsi, extra popup naya tab; finance audit report (9 points, sirf report).
- [x] W45 Admin / cashier commission office ka case banaye to commission ka faisla (poora / nahi / partial + member); office balance se department rows bahar; bonus / discount member ke account mein; discount commission se sirf fixed office; dashboard pending bina CANCELLED.
- [x] W46 Courier queue: har case par delivery address ki ek line (lamba ho to "poora" → click par poore address ka view: case #, student, Roll / Reg, category, office, Copy), list mein case # ke saath naam + Roll / Reg.
- [x] W47 Courier queue do pages ("Waiting for courier slip" default + "Delivered"); Files tab ke Courier section se printing / attestation files ka duplicate block khatam; UI duplicates saaf (dept commission card ek jagah + sahi jumla, office entries bina DEPT_COMMISSION, partner par commission tile nahi, set naam double nahi, dept page par ek complete button, remarks patti, queue ke duplicate chips, remark dobara-bhejna guard).
- [x] W48 Courier queue se hi slip upload (detail page nahi): button → picker → WhatsApp jaisa preview (crop / rotate), kai slips chuni ja sakti hain magar ek upload mein ek (izafi delete lazmi), doosri slip ke liye dobara "Aur slip add karein" (waiting + delivered dono pages).
- [x] W49 Courier / dept tabs ki duplication: office users ke liye "All cases / … queue" chips nahi (navbar mein hain), heading dept ka naam, printing / courier rows par status chip nahi, admin ke active courier chip par dohri ginti nahi.
- [x] W50 Booking office ko courier slip: Overview mein sab se upar "Courier slip" card (thumbnail + Dekhein / Download), mobile par case tabs 3x2 grid (Files tab chhupa nahi), slip upload par booking office ko notification, Files tab ki list live taaza.
- [x] W51 Department kharche: courier slip ke saath courier amount (case expense, partner pool % ke mutabiq, commission office rule), printing / attestation / courier ka Other kharcha (comment lazmi, sirf admin profit), "Admin se wasooli baqi", wapsi aur commission ki payment request + accept (teeno alag), Finance KPI "Payable expenses" + Department kharche section, commission office ka expense % rule (default 0, sirf naye cases) + har expense par admin ka %.
- [x] W51.1 Courier kharcha list se hi (slip button ke neeche amount + Add), slip preview se amount hataya.
- [x] W52 Department kharche admin ke review ke baad hi system mein: DeptExpenseRequest (PENDING / ACCEPTED / REJECTED), Payments tab ka sub-tab "Department kharche" (badge, Review baqi / Manzoor / Wapas, raqam theek kar ke manzoor, wajah ke saath wapas), user ke liye review status + cancel, navbar Payments badge mein ginti.
- [x] W53 "Other kharcha" → "Other expenses" (New other expenses); Mera account: teen hisaab lines (Commission → Courier → Other) aur har line ke neeche us ki payment request, phir teeno ki detail lists, phir baqi.
- [x] W54 Kharchon ki wapsi advance mein (baqi minus, "Advance" button / warning, KPI mein alag); case delete par department kharche ka admin faisla: Other expenses / usi office par rahe (OfficeExpense + member hisse wahi) / har jagah se reverse.
- [x] W55 Bykea kharcha: courier list mein har case par Courier + Bykea lines (case card par bhi), admin review, manzoori par case expense (booking office formula wahi), courier user ki wapsi Other expenses mein.
- [x] W56 Filing tabs (Pending for file / Filing complete); dobara kaam ka dept commission case kharcha (formula se minus, double nahi); booking office edit error fix; extra services (reissue / attestations / musadiqa / custom, ek amount, agreed mein, list + hover breakdown, Musadiqa queue); commission office extra payment tukron mein (% ya Rs, tay shuda dobara nahi).
- [x] W57 Delete / badlaav ke baad purana data zinda nahi: payment delete / kam ya agreed badalne par extra faisle (tukre) permanent khatam + naya sawal, purana extraSharePercent khatam, partner snapshot reset, payment ki wajah wala stage wapas; admin status "Attestation" par case ki attestations ki list; reissue tasveer upload theek (+ badi photo chhoti).
- [x] W58 Client picture filing department ko: filing queue row + upload modal + filing / department view mein thumbnail, Dekhein (zoom) aur Download; stable link (expire nahi), cross-office sirf FILING permission.
- [x] W59 Extra service ka auto remark saaf: ek remark, har department ki line tarteeb se (Filing → Printing → Attestation (dobara / nayi) → Courier), departments ko Rs nahi; auto naam "Attestation (A, B)"; purane remarks / naam migration se naye andaz mein.
- [x] W60 Dates ka nizaam mazboot: built-in chhuttiyon ka calendar (Iqbal Day, Eid, Ashura, Milad; Saudi Eid / National Day), har attestation apne mulk / sheher / din ke qaide se (Mofa Saudi = Saudi working day), sakht tarteeb Board → UV / QR ibcc → Special Mofa → Saudi Embassy → Mofa Saudi (planner + set engine + haath ki date par check), dates foran (one-by-one / bina set / extra service / set case ki extra attestation), Medical / CPLS Special Mofa date bug, zehreeli FALLBACK cache khatam, AI sirf izafi band din (OfficeDateScan), "Sab dates check karein" + roz ka cron, read-only audit script.
- [x] W61 Har date ka ONLINE check: Tavily (internet khabrein) + attached AI (DeepSeek) faisla + saboot (OfficeDayCheck), 20 din se aage tentative, 20 din ke andar roz dobara, band mila → date aage + remark + nayi date ka check; case page khud check chalata hai; admin ki ghalat date → qareeb tareen working day; Setup "Dates ka online check" panel (Tavily key + test); badges.
- [x] W62 Notifications sirf mutaliqa users ko: remark notification inbox ke qaide se (booking sirf apne office ka), kaam karne wala khud nahi (exclude), attestation dept dono roles ("atta" bug), read-only notifications audit script.
- [x] W63 Roll Number 22–29 par set (v) Board + UV ibcc bhi dim (steps se pehchan); attestation date badge se AI check ka waqt / tareekh hataya.
- [x] W64 Cases list: Expected printing ki jagah Last activity (kaam + waqt), tarteeb aakhri activity se (naya upar); har audit action se update; purane cases audit history se backfill.
- [x] W65 1Y BBTE + 2Y BBTE ke baqi Sets of Attestations: Board + Back / Current Navttc (+ Special Mofa), Board; 2Y par izafi Board + QR code ibcc (+ Special Mofa) — DAE 3Y BBTE wale formulas, live par bane.
- [x] W66 Pehli payment receive ke baad Set of Attestations (chunna / badalna / hatana) aur attestations add / remove sirf admin — booking office ko warning + "Extra service book karein"; booking office ki extra service par admin ko remark (office, service, amount) + notification mein office.
- [x] W67 Admin ka manual courier kharcha (Courier → Courier kharcha, Bykea → Other expenses; bina case sirf admin profit se, case chunein to us case ka kharcha booking office formula se) + payment request "Force accept" (department users + booking office members; ledger / audit / chip / notification mein "Force accept (admin)").
- [x] W68 Cases search case ki har tafseel mein (address, category / technology, set, notes, services, attestations, courier / board / online number, label, office) — har lafz alag, har user sirf apni dekhne wali tafseel; list wahi.
