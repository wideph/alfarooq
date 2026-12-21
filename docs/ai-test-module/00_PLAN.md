# Kabiliq Test module (andar ka naam "AI Test") — plan, design aur file map

> 2026-12-20 se module ka naam **Kabiliq Test** hai (portal `/kabiliq`, admin `/admin/kabiliq`,
> teen zabanen, certificates). Upgrade ke faisle: `02_KABILIQ_UPGRADE.md`; SEO + design (zaban URL mein
> `/ur`, `/en`, `/ar`; mulk ke hisaab se zaban; pages — §6; **maujooda design "security document" — §7; catalog +
> Analytics — §8**): `03_SEO_DESIGN.md`. Andar ke naam
> (`AiTest*` models, `/api/ai-test`, `src/**/ai-test`, cookie `ai_test_session`) jaan boojh kar wahi.

> Agla agent: pehle ye file, phir `01_AGENT_LOG.md` ki **aakhri entry** parhein aur us ke
> "Next step" se kaam jari rakhein. Kaam rokne se pehle log mein apni entry likhein aur
> neeche checklist tick karein.

## 1. Owner ki requirement (2026-12-16, khulasa)

Student ki technology ke mutabiq AI se test. Alag domain / subdomain par (admin panel se set).

1. **Hidayat page (Urdu)** — admin hidayat add / edit / delete / tarteeb (upar-neeche) kar sake.
2. **Register** — naam, walid ka naam, Diploma type, us diploma ki technology. Disclaimer: "data
   ghalat hua to natija faida nahi dega — naam / walid ka naam dobara check karein".
   Diploma types + technologies admin CRUD.
3. **Login set** — username = email, password. Password reset manual nahi: "password badalne ke
   liye is email par email karein: wideph6@mail.com" (admin settings se badal sakta hai).
4. **Payment** — admin ka set kiya account / bank detail + saaf warning: sirf isi account mein
   payment; kisi aur account mein payment par fraud ki zimmedari aap ki. Fees 1000 (admin set) pay
   kar ke slip upload. "Payment ke 48 ghante baad kisi bhi waqt Click to Test button nazar aana
   shuru ho jayega."
   **Discount code** (admin create, limited entries): partial → baqi fees ki slip; full → foran
   Click to Test.
5. **Admin allow** → student ko "Click to Test" button.
6. **Test** — camera permission → selfie cam (video call ki tarah chhoti tasveer ek taraf) →
   poori recording → screen par dobara fraud / account warning → AI ke 5 aasaan short sawal
   (jawab awaz mein, recording mein) → 5 MCQ (AI khud score kare; score sirf admin ko).
7. **Admin review** — recording + AI ke sawal + MCQ natija; Pass / Fail + fail ki wajah (optional,
   student ko nazar aaye). Natija declare hote hi recording khud delete.
8. **Fail** → usi fees mein ek dafa dobara test; admin kisi khas soorat mein band kar sake.
9. **Purana record** — admin kisi tareekh se purane tests ka record delete kar sake. (2026-12-20 se: sirf
   recording aur sawal / jawab delete; test ka khulasa, students, payments aur certificates mehfooz.)
10. AI = system ki pehle se maujood key (`SiteSettings.botProvider/botModel/botApiKey`).
11. Testing + ready-to-deploy + ye log.
12. **Levels (2026-12-17)** — diploma test ke 5 level: 1 aasaan … 5 sab se mushkil; sawal bhi 1 mein
    sab se kam, har agle mein zyada. AI Pakistani taleemi nizam ke mutabiq sawal banaye. Har level ki
    mushkil (AI hidayat) aur sawalon ki tadaad admin set kare. Student apna qabiliyat ka level khud
    chune, AI usi ke mutabiq test banaye; admin ko har test ke saath us ka level nazar aaye.

## 2. Design faisle

- **Sirf nayi tables** (koi purani table / column nahi badla) → migration apply hone se pehle bhi
  baqi site ki queries nahi tootein. Migration: `prisma/migrations/20261216120000_ai_test_module`.
- **Student portal** routes `src/app/ai-test/*` (Urdu, RTL). Admin `src/app/admin/ai-test`
  (Roman Urdu, baqi admin jaisa).
- **Domain**: `AiTestSettings.testDomain`. `src/middleware.ts` → `src/lib/ai-test/test-host.ts` →
  `/api/ai-test/host` (CDN 30s + 10 min purana; isolate memory: 15s seedha, 15–60s peeche refresh, 60s+
  pehle taaza) se domain parhta hai. Thanda isolate (naya deploy / kam traffic wala ilaqa): domain build ke
  waqt bhi yaad rakha jata hai (`next.config.ts` → `KABILIQ_BAKED_HOST`, sirf Vercel build par), warna 8s
  tak intezar; nakaami yaad nahi rakhi jati — pehle is haal mein test domain par main website dikh jati thi
  (`03_SEO_DESIGN.md` §6.6). **Domain badlein to ek dafa redeploy behtar** (build wala domain taaza ho).
  - Request ka host == testDomain → path `/x` ko `/ai-test/x` par **rewrite** (`/api`, `/_next`,
    files waise hi). Request header `x-ai-test-base: ""` → links `/register` (prefix ke baghair).
  - Doosre host par `/ai-test/*` aur testDomain set ho → us domain par redirect (localhost /
    *.vercel.app par nahi, taake test ho sake).
  - `kabiliq.com` aur `www.kabiliq.com` ek hi maane jaate hain (Vercel aksar ek ko doosre par 308
    karta hai). Portal ke jawab par header `x-ai-test-portal: 1`; admin Settings → "Domain check"
    (`/api/admin/ai-test/domain-check`) saved domain par (1) isi project ka `/api/ai-test/host` aur
    (2) home page par ye header dekhta hai.
  - Domain khali → portal main domain par `/ai-test` par chalta hai.
  - Owner ko: domain Vercel project → Settings → Domains mein add + DNS CNAME.
- **Student auth**: apni cookie `ai_test_session` (JWT, secret = `JWT_SECRET + "::ai-test"`, admin
  token se alag), bcrypt password. Admin student ka password reset kar sakta hai.
- **Payments**: `AiTestPayment` (slip, discount, amountDue, status pending/approved/rejected,
  `attemptsAllowed` default settings se 2, `attemptsUsed`). Approve → `student.testAllowed = true`.
  Full discount → payment khud approved. Reject → code ki entry wapas.
- **Eligibility** `src/lib/ai-test/state.ts` (pure function, test script se check): approved payment
  ke attempts baqi + testAllowed + natija passed / review mein na ho + (fail ke baad) retakeBlocked
  na ho. Counters payment / student par hain, is liye purane attempts delete karne se kuch nahi
  toot-ta.
- **AI sawal** `src/lib/ai-test/questions.ts` — `callBotJson` (bot-ai.ts) se JSON; normalize, MCQ
  options shuffle (sahih jawab server par, client ko kabhi nahi). Pichle attempts ke sawal "repeat
  na karo" list mein.
- **Levels** (§1.12) `AiTestLevel` (PK `level` 1–5; naam, studentNote, difficulty = AI hidayat,
  shortCount, mcqCount, isActive). Defaults `src/lib/ai-test/levels.ts` `DEFAULT_LEVELS` (= migration
  `20261217120000_ai_test_levels` ka seed): 3+5, 4+7, 5+10, 6+13, 8+15. Khali naam / hidayat =
  default. `AiTestStudent.level` (register par zaroori; dashboard se test se pehle ya fail ke baad
  badal sakta hai — jari test / review / pass par nahi; admin Students tab se). `AiTestAttempt`
  par snapshot `level`, `levelName`, `levelDifficulty`. Level na ho (purana student) → dashboard
  "Click to Test" ki jagah level chunwata hai, start 409.
- **AI sawal ki tadaad**: har group se `BATCH_SPARE` (1) sawal zyada mangwaya jata hai aur kam aayen to bhi qubool
  (`parseGeneratedQuestions(…, minimum)`); dohraye hue nikal kar kami ho to do dafa tak aur. Pehle AI ka ek dohraya sawal
  level 5 (8 + 15) ka test rok deta tha (2026-12-21 e2e: 14/15).
- **AI sawal tezi**: short aur MCQ alag, har ek ≤ 4 sawal ke groups (`splitBatches`) — sab calls
  saath saath; har group ko syllabus ka alag hissa; `mergeUniqueQuestions` dohraye hata kar kam hon
  to ek top-up call. DeepSeek ka "thinking" band (`callBotJson(..., { noThinking: true })`) — warna
  v4-pro 4 mushkil MCQ par 3680 reasoning tokens, 30s+, jawab adhoora (`finish: length`). Ab level 5
  (8 + 15) ~7s.
- **Recording**: MediaRecorder (webm / mp4), 10 second ke tukde → `POST
  /api/ai-test/attempt/[id]/chunk` (har tukda < 4 MB, Vercel limit ke andar) → storage
  (`src/lib/ai-test/storage.ts`: R2 configured ho to R2, warna Supabase Storage; key par `r2:` /
  `sb:` prefix). Row `AiTestRecordingChunk`. Page reload / resume = naya `segment`.
  Admin playback: tukde same-origin route se la kar Blob → `<video>`. Natija → files + rows delete.
- **Resume**: in-progress attempt 3 ghante tak jari rakh sakte hain (progress save hota hai); us ke
  baad khud "submitted" (adhoora) ho jata hai.

## 3. File map

| Hissa | File |
| --- | --- |
| Schema | `prisma/schema.prisma` (AiTest* models + `AiTestCertificate`), migrations `20261216120000_ai_test_module`, `20261217120000_ai_test_levels`, `20261220120000_kabiliq_upgrade` |
| Lib | `src/lib/ai-test/{settings,session,state,questions,levels,storage,discount,texts,attempts,dashboard,http,parse,catalog}.ts` (`catalog.ts`: chalu programs + shoba + namoone ka certificate) |
| Zabanen | `src/lib/ai-test/i18n/{index,en,ur,ar}.ts` (dictionary; `en.ts` = dhancha), `i18n-server.ts` (cookie `kq_lang`), `content.ts` (admin mawaad ke `i18n` tarjume: `pickText` / `mergeI18n`), client `portal/PortalProvider.tsx` (`useT`, `useLocale`), `portal/LanguageSwitcher.tsx` |
| Naam / raaste | `src/lib/ai-test/{names,portal-server,portal-client}.ts`; `/kabiliq/*` → andar `/ai-test/*` (middleware), purana `/ai-test/*` → 308 |
| Certificate | lib `src/lib/ai-test/{certificates,certificate-code,pdf}.ts`; UI `src/components/ai-test/certificate/{draw.ts,CertificateCard.tsx,fonts.ts}`; verify pages `src/app/ai-test/verify/**`; admin API `api/admin/ai-test/certificates/**`, tab `admin/CertificatesTab.tsx` |
| Auto-translate | `api/admin/ai-test/translate`, `admin/shared.tsx` `TranslationEditor` |
| SEO | `src/lib/ai-test/{seo,locale-path}.ts` (index hone wale pages, mulk → zaban); routes `src/app/ai-test/{robots.txt,sitemap.xml,manifest.webmanifest,og-image.png,icon/[size]}/route.ts(x)`; `privacy/page.tsx`; fonts `portal/fonts.ts`; home ka namoona `portal/SampleCertificate.tsx` |
| Design | `portal/{css,styles}.ts` (design system — "security document" andaaz, `03_SEO_DESIGN.md` §7), `portal/guilloche{,-paths,-url}.ts(x)` + `public/kabiliq-guilloche.svg` (bareek naqsh, mohr; file `scripts/kabiliq-guilloche.ts` se), `portal/marketing.tsx` (mushtarka hisse), `portal/HeroVisual.tsx`, `portal/Motion.tsx` (halki harkat, ginti), `portal/SiteNav.tsx` (menu, mobile menu, zaban ka mashwara), `portal/AuthAside.tsx`, `portal/SampleShowcase.tsx`; pages `src/app/ai-test/{guidelines,programs,certificate,faq}/page.tsx` |
| Catalog + talash | `scripts/kabiliq-catalog/{data,seed}.ts` + `README.md` (BBTE + BMFQ: 13 programs, 324 technologies), `src/lib/ai-test/{catalog,search}.ts`, `api/ai-test/catalog`, `portal/{TradeFinder,ProgramExplorer}.tsx`, `portal/program-icons.ts` |
| Course outlines | `src/lib/ai-test/{outlines.json,outlines,outline-key,outline-shape}.ts` (285 courses × 5 level; topics baantna), `scripts/kabiliq-outlines/{generate,check}.ts` + `README.md`; pages `src/app/ai-test/outline/{page,[key]/page}.tsx`, `portal/marketing.tsx` `OutlinePromise` / `OutlineLevel`; AI prompt `questions.ts` (outline topics, ratta nahi, level ke hisaab se gehrai) |
| Doosra shoba / naya test | `state.ts` `examChangeMode`, `api/ai-test/me/exam`, `StudentDashboard.tsx` `ExamChooser` (shoba + level + zaban; pass ke baad / moqe khatam hone par naya test; admin ka "dobara test band" ho to locked; purane certificates ki fehrist) |
| Test ke dauran zaban | `question-translate.ts` (short ek hissa + MCQ 6-6 ke hisse saath saath, id / options ke number se tarteeb ki hifazat, attempt mein mehfooz; fi attempt 4 AI daur ki hadd), `api/ai-test/attempt/language`, `TestRunner.tsx` (zaban ke button), admin review mein "lang" nishan |
| Admin ginti / ghanti | `src/lib/admin-alerts.ts`, `api/admin/nav-counts`, `src/lib/admin-counts-client.ts`; AdminNav, Kabiliq tabs, courses page par ginti; notification bell (office users) |
| Hifazat | `next.config.ts` (headers), `src/lib/{csrf,rate-limit,file-sniff,jwt-secret}.ts`, middleware (CSRF), login / register / discount / bot chat / course sawal / visitors track par hadd, slip ki qisam bytes se, admin ikhtiyarat (`api/admin/users`) — `03_SEO_DESIGN.md` §9.2–9.3 |
| Analytics | `portal/Analytics.tsx`, `src/lib/ai-test/analytics.ts`, env `KABILIQ_GA_ID` (`03_SEO_DESIGN.md` §8.2) |
| Levels | API `api/admin/ai-test/levels` (+`[level]`), `api/ai-test/me/level`; UI `admin/LevelsTab.tsx`, `portal/LevelPicker.tsx` |
| Middleware | `src/middleware.ts` (domain rewrite / redirect, zaban), `src/lib/ai-test/test-host.ts` (domain ki pehchan), `next.config.ts` (build ke waqt ka domain) |
| Student API | `src/app/api/ai-test/**` |
| Admin API | `src/app/api/admin/ai-test/**` |
| Student pages | `src/app/ai-test/**`, components `src/components/ai-test/portal/*` |
| Admin page | `src/app/admin/kabiliq/page.tsx` (+ `layout.tsx` certificate fonts; purana `admin/ai-test` → redirect), components `src/components/ai-test/admin/*` |
| Permissions | `aiTest:read`, `aiTest:write` (`src/lib/auth.ts`, SubAdminPanel, AdminNav) |
| Test | `scripts/test-ai-test.ts` (`npm run test:ai-test`) |

## 4. Checklist

- [x] Schema + migration
- [x] Lib (settings, session, state, questions, storage, discount, texts)
- [x] Middleware domain routing + /api/ai-test/host
- [x] Student API (config, register, login, logout, me, discount, payment, attempt start /
      progress / chunk / submit)
- [x] Admin API (settings, instructions, diplomas / techs, codes, students, payments, attempts
      review / decide / recording / purge, AI preview)
- [x] Student pages (hidayat, register, login, dashboard, test runner)
- [x] Admin panel (tabs)
- [x] Global widgets portal par chhupe (bot chat, home button, visitor tracker)
- [x] typecheck / lint / build
- [x] Test: logic script + local Postgres par migration + AI sawal asal key se
- [x] Commit + push (wideph) — 4179c79
- [x] Live migration (`prisma migrate deploy`) — owner ki ijazat se, 2026-12-17
- [x] Levels: schema + migration `20261217120000_ai_test_levels`, lib, API, register / dashboard /
      admin Levels tab, AI check level, tests (logic 56, e2e 78)
- [x] Levels: live migration (owner ki ijazat) → phir push — 2026-12-20
- [x] Kabiliq upgrade (naam, teen zabanen, certificates, naya design) — `02_KABILIQ_UPGRADE.md`

## 5. Deploy (owner ke liye)

1. **Migration** (nayi tables / nayi khali columns, purana data nahi chhuta): owner ki ijazat se
   `npx prisma migrate deploy` (DIRECT_URL = Supabase session pooler 5432), ya Supabase SQL editor
   mein `prisma/migrations/20261216120000_ai_test_module/migration.sql` chala kar
   `_prisma_migrations` mein row (behtar: `migrate deploy`). Migration ke baghair code deploy ho to
   baqi site theek chalti hai; sirf AI Test pages "tayyar ho raha hai" / admin 503 dikhate hain.
2. `git push` → Vercel deploy (koi naya env var zaroori nahi; AI key = Admin → Settings → AI bot).
3. Admin → **AI Test** → Settings: fees, bank / account, (optional) domain; Diploma / Technology
   add; "AI check" se sawal dekh lein; Hidayat check.
4. **Alag domain / subdomain**: Vercel → Project → Settings → Domains mein add (misal
   `test.example.com`), DNS mein `CNAME test → cname.vercel-dns.com`; phir Admin → AI Test →
   Settings → domain likh kar save (~1 minute). Main domain ka `/ai-test` khud us domain par chala
   jata hai.
5. Sub-admin ko ijazat: Admins → permission "AI Test" (read / write).

## 6. Testing

- `npm run test:ai-test` — logic (state machine, discount, AI parse / shuffle, levels, prompt,
  groups, domain, middleware, dictionaries ur / en / ar, tarjume, naam, certificate number, PDF,
  zaban ke URL, mulk → zaban, hreflang / canonical, SEO ke matn ki lambai, shoba (medical / technical),
  thande isolate par domain ki pehchan, sakht qaide + AI jaiza, catalog ka data, talash, zeli group, Analytics ka
  raasta, naqsh ki file, AI ke faltu sawal, course outlines (285 durust, topics baantna, prompt), doosra shoba,
  test ke dauran tarjuma (tarteeb ki hifazat, 6-6 ke hisse), CSRF, slip ki qisam, ghalat koshishon ki hadd (wapsi, memory),
  domain ke IP roop, AI ka JSON, chhoti "dohrana mat" fehrist + prompt ki tarteeb, jaize ka doosra daur) — 271 checks.
- E2E (local Postgres + asal AI key): `scripts/ai-test-e2e/README.md` — 188 checks (levels, level 5
  ke 8 + 15 sawal, Arabic / English test, pass → certificate → verify → revoke / restore / refresh,
  medical diploma ki line, mulk ke hisaab se zaban (QR link bhi), naye pages, SEO: robots / sitemap /
  share image / JSON-LD / favicon, purge = sirf recording + sawal / jawab, catalog API, chuna hua shoba
  hidayat → register tak, course outline pages + sitemap, shoba badalna / naya test, test ke dauran zaban, SVG slip rad,
  CSRF 403, hifazati headers, "dobara test band" wala student khud naya test nahi khol sakta) — 217 checks.
