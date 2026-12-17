# AI Test module — agent log (append-only)

Har entry: kya kiya, kahan ruka, **Next step**. Naya agent aakhri entry se shuru kare.

## 2026-12-16 — Entry 1: shuruaat

- Codebase parha: admin auth (`src/lib/auth.ts`), AI = `SiteSettings.bot*` + `callBotJson`
  (`src/lib/bot-ai.ts`), storage (Supabase `src/lib/storage.ts`, R2 `src/lib/office/r2.ts`),
  middleware, root layout widgets (BotChatWidget / FloatingHomeButton / VisitorTracker pathname se
  chhupte hain).
- Local PostgreSQL 18 maujood (`C:\Program Files\PostgreSQL\18\bin`) — migration local test ho sakti
  hai (scratchpad mein temp cluster).
- Plan `00_PLAN.md` likha.
- **Next step**: schema + migration, phir lib.

## 2026-12-16 — Entry 2: schema + lib + middleware + saari APIs

- **Schema**: 9 nayi models `AiTest*` (schema.prisma ke aakhir mein). Migration
  `prisma/migrations/20261216120000_ai_test_module/migration.sql` (IF NOT EXISTS, FK DO block,
  settings row + 9 Urdu hidayat seed). `prisma format` poori file re-align karta hai — mat chalayein
  (purane models ka diff banta hai); sirf naya block formatted joda.
- **Lib** `src/lib/ai-test/`: texts (Urdu defaults), settings (+ `getCachedTestDomain`, tag
  `ai-test-host`), session (cookie `ai_test_session`, alag secret), state (`computeDashboardState`,
  `scoreMcqs` — pure), discount (+ `parseCodeBody`), parse (str / int, bina dependency), storage
  (R2 ya Supabase, `r2:` / `sb:` prefix), questions (AI, `callBotJson`, shuffle), attempts (submit,
  stale finalize 3 ghante, recording delete), dashboard (`loadStudentDashboard`), http (guards).
- **Permissions**: `aiTest:read` / `aiTest:write` (auth.ts, SubAdminPanel, AdminNav "AI Test").
- **Middleware**: test domain rewrite / redirect (`src/middleware.ts`).
- **Student API** `src/app/api/ai-test/`: host, auth/{register,login,logout}, me, discount, payment,
  attempt/{start,progress,chunk,submit}.
- **Admin API** `src/app/api/admin/ai-test/`: settings, instructions(+[id], PUT = tarteeb),
  diplomas(+[id]), technologies(+[id]), codes(+[id]), students(+[id]: password / grantAttempt /
  toggles / delete), payments(+[id] approve / reject, [id]/slip), attempts(+[id], [id]/chunk,
  [id]/decide, purge), ai-preview.
- **Next step**: typecheck theek karna; phir student pages (`src/app/ai-test/*`) + admin panel UI.

## 2026-12-17 — Entry 3: student portal UI

- `src/app/ai-test/{layout,page,register,login,dashboard,test}` + components
  `src/components/ai-test/portal/{PortalProvider,PortalLogoutButton,SetupMissing,ui,RegisterForm,LoginForm,StudentDashboard,TestRunner}.tsx`.
- Base path: middleware alag domain par `x-ai-test-base: root` → `getPortalBase()` "" ; warna "/ai-test".
- Widgets: BotChatWidget / FloatingHomeButton / VisitorTracker `/ai-test` aur DOM marker
  `#ai-test-portal` (`src/lib/ai-test/portal-client.ts`) par band; layout CSS `[data-site-chrome]` chhupata hai.
- TestRunner: camera PEHLE (ijazat na mile to attempt nahi banta) → `/attempt/start` (AI) → warning +
  bank (recording chal rahi) → short sawal (5s baad "agla") → MCQ (ek ek) → confirm → recorder stop →
  submit → baqi tukde upload (3 min tak). Self-view + mic meter. 10s chunks, 200 kbps.
- **Next step**: admin panel UI `src/app/admin/ai-test/page.tsx` + `src/components/ai-test/admin/*`.

## 2026-12-17 — Entry 4: admin panel UI

- `src/app/admin/ai-test/page.tsx` (AdminPageFrame, Suspense, stable `notify`) +
  `src/components/ai-test/admin/{shared,AiTestAdminPanel,AttemptsTab,PaymentsTab,StudentsTab,CodesTab,CatalogTab,InstructionsTab,SettingsTab}.tsx`.
- Tests tab: review modal (recording tukde → Blob video, webm duration fix, sawal par "seek"),
  expected answers, MCQ sahih / ghalat, score sirf admin, Pass / Fail + wajah + dobara band →
  recording delete. Purana record delete (dry run → loop).
- tsc 0, `next lint` (naye files) 0.
- **Next step**: `scripts/test-ai-test.ts` (logic) + local Postgres par migration + e2e API test.

## 2026-12-17 — Entry 5: testing + chhoti behtariyan

- **Logic** `npm run test:ai-test` → 37/37 (state machine, discount, AI parse / shuffle, domain,
  middleware rewrite / redirect mock fetch ke saath).
- **Migration** local Postgres 18 (scratchpad, port 55467): tamam migrations + naya
  `ai_test_module` lagi; `migrate diff` mein AiTest ka koi farq nahi (sirf purane Bot / Visitor
  indexes ka pehle se maujood farq); migration.sql dobara chalane par error nahi (idempotent).
- **Build** `next build` 3 dafa exit 0 (local DB ke saath).
- **E2E** `scripts/ai-test-e2e/` (README) → 58/58, asal AI = live `SiteSettings` (deepseek /
  deepseek-v4-pro, read-only copy): sawal 10.6s / 15.6s, retake mein 0 sawal repeat; slip +
  reject + code wapas; FULL100 auto-approve; recording upload / admin playback bytes / decide par
  delete; retake; Moqa; dobara band; purge; student delete (storage khali). Browser: hidayat +
  register page RTL / Nastaliq theek, bot / home button portal par nahi.
- **Behtari**: (1) `generateTestQuestions` kul budget 52s (Vercel 60s ke andar; client khud
  dobara bulata hai). (2) Portal pages DB se student check (`getCurrentStudent`) + dashboard 401
  par logout → delete / band student ka login↔dashboard loop nahi. (3) Local `.env` mein R2 /
  Supabase service key nahi → `AI_TEST_LOCAL_STORAGE_DIR` (sirf local, cloud storage na ho to).
- Port 3000 par owner ka koi doosra project (dev server) chalta hai — local test 3917 par.
- **Commit**: 4179c79 (origin main, wideph). **Live migration abhi NAHI lagi** — owner ki ijazat ka
  intezar (`npx prisma migrate deploy`). Tab tak live par AI Test pages "tayyar ho raha hai" / admin 503.
- **Next step**: owner ijazat de to live `prisma migrate deploy`; phir Admin → AI Test → Settings
  (fees, bank, domain) + Diploma / Technology add + "AI check".

## Entry 6 — 2026-12-17 — Live migration lag gayi

- Owner ne ijazat di ("chala do"). `prisma migrate status`: sirf `20261216120000_ai_test_module`
  baqi thi → `npx prisma migrate deploy` → kamyab.
- Live DB (read-only check): 9 `AiTest*` tables, 8 foreign keys, settings row `default`
  (fees 1000, resetEmail wideph6@mail.com, waitHours 48, attemptsPerFee 2, domain khali),
  9 hidayat.
- Live site (`alfarooq-services.vercel.app`): `/api/ai-test/host` 200 `{"testDomain":""}`,
  `/ai-test` + `/ai-test/register` 200 (hidayat nazar aati hain, "tayyar ho raha hai" nahi),
  `/api/admin/ai-test/settings` bina login 401 (503 nahi).
- **Next step (owner)**: Admin → AI Test → Settings mein bank / account details (abhi khali) +
  fees check; Diploma / Technology add karein (koi seed nahi — inke baghair register nahi hota);
  "AI check"; alag domain chahiye to Vercel Domains + DNS CNAME `cname.vercel-dns.com`, phir Settings.

## Entry 7 — 2026-12-17 — Test domain par main website khulna (cache der)

- Owner: Settings mein `test-your-skill.vercel.app` + Vercel mein add kiya → kholne par main
  website. Jaanch: live par ab `/` → `X-Matched-Path: /ai-test` (portal, hidayat), `/register` 200,
  `/dashboard` → `/login`. `NEXT_PUBLIC_SITE_URL` production par set nahi (robots mein `Host`
  nahi) → canonical 308 nahi; service worker nahi. Wajah: domain 3 jagah cache — CDN
  (`s-maxage=60, stale-while-revalidate=300`) + middleware memory (60s, hamesha peeche refresh).
  Kam traffic par purana khali domain kai minute / kai reload tak → us dauran main site.
- **Fix**: `/api/ai-test/host` CDN `s-maxage=15, stale-while-revalidate=30`; middleware 15s
  seedha, 15–60s peeche refresh, 60s+ pehle taaza fetch; fetch nakaam ho to bhi waqt likha
  (har request 2.5s intezar na kare). Settings hint "~1 minute". Test: 39/39 (2 naye: domain
  badla → 60s baad pehli request naya domain; host API band → purana domain chalta rahe).
- Note: main domain bhi `.vercel.app` hai → us par `/ai-test` test domain par redirect nahi hota
  (preview hosts wala qaida) — dono jagah portal chalta hai; koi nuqsan nahi.
- **Next step (owner)**: Settings mein bank details, Diploma / Technology add, "AI check".
