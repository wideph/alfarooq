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

## Entry 8 — 2026-12-17/18 — Test ke 5 levels

- **Owner**: diploma test ke 5 level (1 aasaan … 5 sab se mushkil; sawal bhi 1 mein kam, har agle
  mein zyada); AI Pakistani taleemi nizam ke mutabiq; har level ki mushkil + sawalon ki tadaad admin
  set kare; student apna level khud chune; admin ko test ke saath level nazar aaye.
- **Bana** (tafseel `00_PLAN.md` §1.12, §2 "Levels" / "AI sawal tezi"):
  - Schema `AiTestLevel` + `AiTestStudent.level` + `AiTestAttempt.level/levelName/levelDifficulty`;
    migration `20261217120000_ai_test_levels` (IF NOT EXISTS, seed ON CONFLICT DO NOTHING, hidayat
    02 / 07 sirf tab badalti hain jab admin ne text na badla ho).
  - `src/lib/ai-test/levels.ts` (DEFAULT_LEVELS 3+5, 4+7, 5+10, 6+13, 8+15; resolve / public).
  - Register par `LevelPicker` (zaroori); dashboard par level + "لیول تبدیل کریں" (test se pehle /
    fail ke baad); level na ho to Click to Test ki jagah chunao; test runner mein level ka naam.
  - Admin: naya **Levels** tab (naam, student wazahat, AI hidayat, tadaad, band / chalu, Default);
    Tests review list + detail mein level badge + AI ko di gayi hidayat; Students mein level + edit;
    AI check mein Level 1–5. Settings se purani global tadaad hata di (DB columns reh gaye).
  - Prompt: Pakistani examiner (DAE boards, TEVTA / NAVTTC), "Test level N of 5" + admin ki hidayat.
- **Masla + hal**: pehle e2e mein level 5 (8 + 15) 45–52s par fail. Naap: `deepseek-v4-pro` 4 MCQ par
  3680 reasoning tokens, `finish: length`, jawab adhoora / khali, 33s. Hal: (1) sawal ≤ 4 ke groups,
  sab saath saath, syllabus ke alag hisse, dohraye hata kar top-up; (2) `callBotJson` mein optional
  `{ noThinking: true }` → DeepSeek ko `thinking: {type: "disabled"}` (deepseek-chat / v4-flash /
  v4-pro teeno 200). Website bot / office calls par koi asar nahi (option sirf AI Test deta hai).
- **Test**: tsc saaf, lint saaf, `npm run test:ai-test` 56/56, local Postgres par migration +
  dobara chalana mehfooz + `migrate diff` AiTest farq 0 + seed == DEFAULT_LEVELS, `next build` 0,
  e2e 78/78 (20s; level 2 → 3.5s, level 5 8 + 15 → 6.6s, AI check level 4 6 + 13 → 4.8s).
  Browser: register par level cards (RTL) + selected; admin Levels tab.
- **Note (pre-existing, chheda nahi)**: website bot chat bhi `deepseek-v4-pro` + `max_tokens 500`
  se `callBotJson` bulata hai — thinking ki wajah se lambe sawal par jawab kat sakta hai; owner ko
  bataya.
- **Next step**: owner ki ijazat → live `prisma migrate deploy` (sirf `20261217120000_ai_test_levels`)
  → phir push (pehle push kiya to live AI Test error dega). Phir Admin → AI Test → Levels dekh lein.

## Entry 9 — 2026-12-20 — Domain par main website (www) + levels live

- **Owner**: Settings mein domain dalne par us domain par AI Test ki jagah website ka doosra hissa.
- **Jaanch**: live settings `testDomain = kabiliq.com`. `https://kabiliq.com/` → Vercel 308 →
  `https://www.kabiliq.com/` → `X-Matched-Path: /`, title "Alfarooq Services" (main site).
  Middleware sirf `host === testHost` dekhta tha; `www.kabiliq.com` ≠ `kabiliq.com` → rewrite nahi.
- **Fix**: `src/middleware.ts` `isTestHost` — `www.` hata kar milao (dono taraf); portal jawab par
  `x-ai-test-portal: 1`. Admin Settings mein **Domain check** button
  (`src/app/api/admin/ai-test/domain-check/route.ts`): isi project se juda? home par portal?
  Hint: www ke saath / baghair dono chalte hain. Test 60/60 (4 naye: www, www/register, shop.
  subdomain par nahi, header). tsc / lint saaf, `next build` 0.
- **Live**: owner ne kaha "migration chalao aur push karo" → levels migration
  `20261217120000_ai_test_levels` live par, phir commits push (tafseel neeche commit / verify).

## Entry 10 — 2026-12-20 — Kabiliq Test: naam, teen zabanen, certificates, naya design

- **Owner**: design "local / beginner" lagta hai → international standard; naam AI Test → **Kabiliq
  Test** (admin bhi); certificate (design + PDF + website par verify); student ko "sirf AI test"
  mehsoos na ho. Zabanen: portal Urdu mein khule, English / Arabic option; registration par test ki
  zaban; certificate teeno zabanon mein (alag ya ikattha), number ek; verify page par zaban.
  "Test ke baad migration + push kar dena." Plan / faisle / checklist / mukammal "badla kya" list:
  `02_KABILIQ_UPGRADE.md`.
- **Bana** (khulasa; tafseel 02 file §1, §3 aur 00_PLAN file map):
  - Schema + migration `20261220120000_kabiliq_upgrade` (i18n JSONB columns, student nameNative /
    fatherNameNative / testLanguage, attempt language, `AiTestCertificate`; data sirf jab default
    text ho). Local: deploy + dobara chalana mehfooz + `migrate diff` AiTest farq 0.
  - i18n: `src/lib/ai-test/i18n/{en,ur,ar,index}.ts`, `i18n-server.ts`, `content.ts`; sab portal
    pages / components / student API errors teeno zabanon mein; `studentServerError` (andar ka error
    student ko kabhi nahi).
  - Raaste: middleware `/kabiliq` ↔ andar `/ai-test`, purana → 308; admin `/admin/kabiliq`.
  - Certificates: issue on Pass / revoke on Fail (decide), dashboard card + PDF (canvas 300 dpi +
    apna PDF writer + `qrcode`), verify pages, admin Certificates tab + APIs (list / issue missing /
    revoke / restore / refresh).
  - Admin: tarjuma khaane (hidayat, settings texts, levels, catalog) + `translate` API ("AI se
    tarjuma"); AI check mein zaban; Students mein native naam + test zaban + certificate; Tests
    review mein zaban + certificate number.
  - Prompt: Arabic rules; non-English test mein `expectedAnswer` hamesha English (e2e mein Arabic aa
    raha tha → fix).
- **Masle + hal**: (1) `ui.tsx` ("use client") se class string server page (home) mein import →
  function ban gayi, hero button be-style → `portal/styles.ts` (server-safe). (2) Certificate footer
  note ribbons / frame par → ribbons chhote, note upar, URL LRE/PDF se seedha; microtext frame ke
  andar. (3) Student start API AI ka andar ka error dikha sakta tha → ek saaf paigham.
- **Test**: tsc saaf, lint saaf, `npm run test:ai-test` 118/118, `next build` 0, e2e 120/120 (24s;
  Arabic level 2 sawal Arabic mein, level 5 English 8 + 15, verify / revoke / restore / refresh,
  auto-translate). Browser (localhost:3917): home ur, dashboard + certificate ur / en, verify ar,
  register en, admin Certificates (preview + 3-page PDF 300 dpi, QR link), Hidayat tarjume.
- **Live**: owner ki ijazat se `prisma migrate deploy` (sirf `20261220120000_kabiliq_upgrade`) —
  read-only jaanch: hidayat 2–9 + nayi 10 tarjumon ke saath, headline Urdu + en / ar, catalog
  naam ur / ar, certificate table (0). Phir commit `2d6e302` push (wideph).
- **Live check** (www.kabiliq.com, deploy ~3 min): title "Kabiliq ٹیسٹ — …", Urdu headline; cookie en →
  "Kabiliq Test — Skills Assessment & Certification" + "Prove Your Skills. Earn Your Worth." + nayi hidayat
  (en); ar → lang=ar + Arabic headline; /register par Urdu diploma / technology naam; /verify 200 (index),
  /verify/KQ-0000-0000-0000 "Certificate not found" (noindex); /kabiliq/login → 308 /login; "AI Test"
  kahin nahi. (Live par hidayat 1 pehle se delete thi — is liye "Kabiliq Test is a standardised…" wali
  line nahi.)
- **Next step (owner)**: kabiliq.com kholein → zaban badal kar dekhein; Admin → Kabiliq Test →
  Settings mein "AI ke liye mazeed hidayat" check karein (abhi likha hai "beginner level student" —
  ye sab levels ko aasaan kar deta hai; khali ya aam hidayat behtar); Hidayat / Levels mein tarjume
  dekh lein; pehle Pass par certificate + `/verify` check.

## Entry 11 — 2026-12-20 — SEO ka poora nizam + naya design (khas tor par Urdu)

- **Owner**: (1) dobara dekho — international standard ke liye mujhe kya karna chahiye, (2) SEO ki
  tamam tarteeb, (3) design — khas tor par Urdu — "wao", international idare jaisa.
  Tafseel / file map: `03_SEO_DESIGN.md`.
- **SEO**: zaban URL mein (`/`, `/en`, `/ar`; main domain `/kabiliq/en/...`) — middleware
  `portalPage` (prefix → header `x-kq-lang` + cookie; `/ur/..` → 308; cookie en / ar + bina prefix →
  307), `locale-path.ts`, `getLocale()` header pehle; links khud prefix lagate hain; switcher asal
  links (test ke dauran chhupa). Canonical + hreflang (+ x-default), Open Graph / Twitter, share
  image `/og-image.png` (next/og), JSON-LD (Organization, WebSite, FAQPage), test domain ki apni
  `robots.txt` + `sitemap.xml` (pehle main website ki aati thi), manifest + PNG icons, theme colour,
  `<html lang>` script. Index: home / verify / privacy × 3 zabanen; baqi noindex.
- **Design**: Urdu surkhiyan + matn Noto Nastaliq Urdu variable (700 / 600 / 400), Arabic surkhiyan
  Noto Kufi, sizes `kq-h1..h3 / kq-lead`; naya home (hero + naqsh, khususiyaat, Kyun Kabiliq,
  Tareeqa, Levels + Programs DB se, asal certificate ka "SAMPLE" namoona, Hidayat, FAQ, CTA), gehra
  footer, header anchors + Register, verify hero, `/privacy` page (sirf code se tasdeeq shuda
  haqaiq). Urdu "سرکاری اکاؤنٹ" → "مقررہ اکاؤنٹ".
- **Masle + hal**: `.webmanifest` 11 huroof — `hasFileExtension` 8 tak tha → zaban ka redirect lag
  raha tha (ab 12); hidayat `dir="auto"` "Kabiliq …" par LTR ho jati thi → huroof dekh kar; share
  image mein ✓ glyph nahi (font network se aata) → SVG.
- **Test**: tsc / lint saaf, `npm run test:ai-test` 144/144, `next build` 0, e2e 135/135 (26s).
  Browser: home ur / en / ar (desktop + 390px), verify, privacy, register, login, dashboard.
- **Live**: koi migration nahi. Commit `abe3562` push (wideph), deploy ~2.5 min. www.kabiliq.com par
  jaanch: `/`, `/en`, `/ar` 200 + apna title / canonical / hreflang (x-default) / "index, follow" /
  JSON-LD (Organization, WebSite, FAQPage) / saare hisse; `/en` `/ar` par cookie set; robots.txt +
  sitemap.xml (9 URL) + og-image.png (205 KB) + icon + manifest 200; `/ur/verify` → 308, cookie en +
  `/verify` → 307 `/en/verify`; `/en/register` noindex, `/ar/privacy` index; "AI Test" kahin nahi.
- **Next step (owner)**: Google Search Console + Bing mein domain (DNS TXT) aur
  `https://www.kabiliq.com/sitemap.xml` jama; `/privacy` ka matn parh lein; idare ki pehchan (naam /
  pata / rabta), Terms + refund policy, pass ka likha hua mayaar, CNIC tasdeeq — list 03 §4.

## Entry 12 — 2026-12-20 — Shanakhti card, sakht sawal + AI jaiza, naya certificate, Search Console / Bing

- **Owner**: (1) test se pehle ID card camera par lazmi + har mutaliqa jagah zikr; (2) AI ke sawalon ke
  qaide sakht (Pakistani taleemi mawaad, har test doosre se mukhtalif); (3) sawal likhne ke baad AI khud
  jaiza le (theek / bakwas / dohraya); (4) certificate ka design "bohat ordinary" → international standard;
  (5) Google Search Console + Bing Webmaster mein kabiliq.com (DNS TXT) + sitemap — Chrome par khud.
  Tafseel: `03_SEO_DESIGN.md` §3a.
- **Bana**: `idcheck` marhala (TestRunner) + zikr 6 jagah + admin "Card dekhein" + Pass ke liye lazmi tasdeeq;
  `questions.ts` sakht qaide + `FOCUS_ANGLES` + cross-student pichle sawal + chief-examiner jaiza aur radd shuda
  sawalon ki jagah naye; certificate ka poora naya layout (patti + mohr + QR tile, aaina RTL); admin layout mein
  gehri Nastaliq ka font.
- **Search engines**: pehle ghalat Chrome profile (zaati Google account) mein property ban gayi thi — owner ne
  toka, woh property hata di; phir `wideph` wale Chrome mein: GSC domain property verified (TXT Vercel DNS),
  sitemap jama; Bing (Google sign-in se account) site verified (CNAME), sitemap jama.
- **Test**: tsc / lint saaf, `npm run test:ai-test` 153/153, `next build` 0, e2e 139/139 (AI jaiza: level 4 par
  32 check / 2 radd / 2 badle). Browser: certificate en / ur / ar.
- **Live**: koi migration nahi. Commit `11d18d1` push (wideph), deploy ~2.5 min; www.kabiliq.com par ID card ka
  zikr home (ur / en / ar), register, privacy mein maujood. GSC: sitemap "Success", 9 pages discovered.
- **Next step (owner)**: ek asli test de kar ID wala marhala + naya certificate dekh lein; Settings →
  "AI ke liye mazeed hidayat" se "beginner" hata dein; GSC mein 1–3 din baad Pages / Sitemaps dekhein.

## Entry 13 — 2026-12-20 — Naya logo, sitaron ki jagah lehrein, certificate v3, mobile, technical + medical

- **Owner**: chhe-kona logo pasand nahi (favicon bhi badlo); certificate behtar hua magar international standard
  nahi; hero ka certificate behtar karo; mobile friendly (tamam devices / zabanen) + mobile se test; sitaron wala
  watermark har jagah se badlo; website technical **aur medical** dono ke test leti hai — har jagah zikr; medical
  certificate license / qanooni practice ke liye nahi — disclaimer; design par mazeed nazar.
- **Bana**: tafseel `03_SEO_DESIGN.md` §5 — naya nishan (4 jagah), `.kq-pattern` lehrein, certificate v3 (guilloche
  frame, serial, mohr, bareek ibarat), hero ka HTML certificate, medical wording + disclaimer (6 jagah) + AI
  prompts, TestRunner mobile patti + wake lock.
- **Test**: tsc / lint saaf, logic 153/153, `next build` 0, e2e 139/139. Browser: hero (en), certificate (en),
  390px par home ur / en, dashboard, verify, register ar.
- **Live**: koi migration nahi. Commit `38fb53a` push (wideph), deploy ~3 min; www.kabiliq.com par naya favicon,
  "technical + medical" matn aur disclaimer (ur / en / ar) maujood, sitaron wala naqsh khatam.
- **Next step (owner)**: asli phone se ek test de kar dekh lein (camera / ID / sawal); medical programs
  Diploma / Technology tab mein add karein aur "AI check" se sawal dekh lein.

## Entry 14 — 2026-12-20 — Naya design + saada dhancha, mulk ke hisaab se zaban, medical-only line, purge, Google

> Note: Entry 11–13 ki tareekhein pehle ghalti se 21 / 22 December likhi gayi thin — asal mein sab 20 December 2026 ko hua
> (isi entry mein durust kar di gayin).

- **Owner (do paigham)**: (1) "ye certificate … license nahi" wali line sirf technical diploma se hatao; "beginner
  level" wali line hatao; design ko "super duper" karo — top skill testing websites se behtar, pehli nazar mein
  samajh aane wala, jo cheez bojh ho alag page par. (2) "Purana record delete" mein na certificate, na student data, na
  payment record delete ho — sirf recording aur sawal / jawab; Google search mein Kabiliq ka logo; Google mein title /
  matn dilkash, aur Urdu / English / Arabic ilaqon ke liye zaban khud; Pakistan mein Urdu, Arab mumalik mein Arabic,
  baqi dunya mein English (certificate ki jaanch bhi); har level ki wazahati line ("شارٹ کورس کیا ہے…") har jagah se
  khatam aur design dobara set; Google Analytics lagi ho to link + tareeqa.
- **Bana**: tafseel `03_SEO_DESIGN.md` §6 — naya design system (`portal/css.ts`, `styles.ts`, Fraunces), roshan hero +
  `HeroVisual`, home 6 hisson mein, naye pages `/guidelines` `/programs` `/certificate` `/faq`, header + mobile
  menu + test ke dauran "focus", login / register ka do-hissa layout, dashboard ka naya header + timeline, naya
  `LevelPicker`; zaban: `/ur` `/en` `/ar` + bina zaban ka "auto" address (cookie → mulk → browser → Urdu), API ki
  zaban Referer se, mashware ki patti; shoba (medical / technical) `i18n.field` mein + admin Catalog mein chunna +
  `CertificateView.medical`; levels se `studentNote` khatam (student + admin UI); purge = sirf recording + sawal /
  jawab; favicon / logo Google ke qabil (`/favicon.ico`, `/icon/*` noindex ke baghair, Organization logo), naye SEO
  title / description, `BreadcrumbList`; Google Analytics ka hook (`KABILIQ_GA_ID`) — abhi band.
- **"Beginner level" wali line**: live Settings ka "AI ke liye mazeed hidayat" pehle hi **khali** tha (owner ne
  2026-12-20 04:55 PKT par save kiya tha) — kuch hatane ko nahi tha. Meri pichli 2 reports mein ye baat purani (ghalat)
  thi. Live database mein is entry ke liye koi tabdeeli nahi hui.
- **Koi migration nahi** (shoba JSON ke andar; `studentNote` column reh gaya, istemal nahi hota).
- **Test**: tsc / lint saaf; logic 200/200; `next build` 0; e2e 180/180 (local Postgres + asal AI key). Browser
  (local): home ur / en / ar (1440 + 390), programs, certificate, guidelines, verify, login, register, dashboard
  (fees / tayyar / pass + certificate), test ka pehla safha, mobile menu, zaban ke mashware ki patti, 320 / 360px.
- **Google ke test se pakra gaya masla** (`03_SEO_DESIGN.md` §6.6): deploy ke foran baad Google ke Rich Results Test
  ko `https://www.kabiliq.com/` par main website ("Alfarooq Services") mili — thande isolate par domain ki pehchan
  2.5s mein na ho to main website dikhti thi (purani kamzori). Theek: domain build ke waqt deploy mein
  (`KABILIQ_BAKED_HOST`), 8s mohlat, nakaami yaad nahi, `src/lib/ai-test/test-host.ts`. Saath hi maloom hua ke
  Google "Organization" (logo) ko rabte ki maloomat ke baghair nahi ginta → email + ContactPoint shamil.
- **Live** (koi migration nahi; live database mein koi tabdeeli nahi): commits `558c778` (design + sab kuch),
  `9b81558` (Organization + favicon ki tarteeb), `d124d78` (domain ki pehchan) — sab wideph, push, deploy.
  www.kabiliq.com par: `/` → 307 `/ur` (Pakistan se; Vercel mulk ka header khud lagata hai — client ka bheja hua
  nahi chalta), cookie en / ar → wahi zaban, QR jaisa link `/verify/KQ-…` bhi; tamam naye pages 200 aur index ke
  qabil, login / register noindex; sitemap 21; `/icon/*` par noindex nahi; `/favicon.ico` Kabiliq ka; `x-kq-baked: 1`;
  level ki wazahati line kahin nahi; live (technical) certificate ke verify page par "license nahi" wali line nahi.
  **Google Rich Results Test (America se, deploy ke foran baad)**: `https://www.kabiliq.com/` → English page
  ("Kabiliq — Prove Your Skills Online…", canonical `/en`) + "Organization — 1 valid item"; `/en/faq` →
  "Breadcrumbs — 1 valid item".
- **Jo test nahi ho saka**: Arab mumalik se asal request (sirf header ke saath local / logic tests; "baqi dunya →
  English" Google ke America wale fetch se tasdeeq shuda); asli phone ka camera.
- **Next step (owner)**: (1) Google Analytics chahiye to ijazat dein — property bana kar Vercel mein `KABILIQ_GA_ID`
  lagana hai (abhi koi Analytics nahi; Search Console → Performance mein Google ke clicks / impressions dikhte
  hain). (2) Medical programs add karte waqt Diploma / Technology tab mein shoba "Medical" chunein. (3) Search
  Console → URL Inspection se home page ki "Request indexing" (naya title / nishan jaldi aaye) — chahein to main kar
  doon. (4) Asli phone se ek test.

## Entry 15 — 2026-12-21 — "Security document" design, BBTE + BMFQ catalog (324), shobe ki talash, Google Analytics

- **Owner**: "bbte.edu.pk ke courses mein se tamam categories aur un ki technologies add karo, aur isi tarah bmfq.edu.pk
  se bhi tamam medical trade add karo. Google Analytics bhi add karo. Aur main is design se bilkul mutmain nahi hun —
  har koshish mein kuch na kuch kharab karte ho… wow factor… most premium, easy to use, mobile friendly, unique, meri
  tamam zarooratein poori kare — apni behtareen designing bana do."
- **Design** (`03_SEO_DESIGN.md` §7): pehle asal kamzori dhoondhi — owner ki screen 1280 × ~500–560 hai aur purana hero us
  mein poora nahi aata tha (button / tasveer neeche kat jati). Naya roop "security document": gehra ink, sunehri mohr,
  guilloche (hisaab se banta SVG — `portal/guilloche.tsx`), haathi-daant kaghaz; English surkhi Cormorant Garamond (certificate
  wala). Hero ab pehli screen par poora (surkhi `min(vw, vh)`), 3D sanad + mohr + phone; ginti aur shobon ki patti;
  levels = paanch "note"; programs ki fehrist; `/programs` par khulne wali fehrist + filter; `/certificate` ke sar mein
  asal namoona; `/verify`, login / register, dashboard, hidayat, sawalat, privacy sab isi andaaz mein. Header hamesha gehra.
- **Catalog** (§8.1, `scripts/kabiliq-catalog/`): BBTE ki 11 categories (283) + BMFQ ke 41 medical trades = **13 programs,
  324 technologies**, teeno zabanon ke naam; zeli group technology ke `i18n` mein (migration nahi); BMFQ ke "Skills Taught"
  → `aiTopics`. Naam board ke likhe hue, sirf saaf ghaltiyan theek (fehrist README mein).
- **Talash**: `TradeFinder` (hero, programs, home) + register form mein talash; `/api/ai-test/catalog`; chuna hua shoba
  `?trade=` se hidayat → register tak.
- **Google Analytics** (§8.2): wideph account mein account "Kabiliq" / property "kabiliq.com" (owner ki ijazat se, Google
  ki sharten qabool), ID `G-EKE9BSWJYM`, Vercel env `KABILIQ_GA_ID` (Production). `portal/Analytics.tsx`: ishtihar denied,
  Europe mein cookie ke baghair, certificate ka number address se nikal kar.
- **Doosra**: e2e mein AI ne ek dafa 15 ki jagah 13 alag MCQ diye → test shuru nahi hua; ab kam reh jayein to do dafa tak
  aur mangwata hai (`questions.ts` `runPart`). Admin ki catalog fehrist khulne-band hone wali + talash.
- **Koi migration nahi.** Live database mein sirf catalog ka izafa (seed `--apply`) — tafseel neeche.
- **Test**: tsc / lint saaf; logic 220/220; `next build` 0; e2e 187/187 (aakhri build par). Browser (local, 1280 × 503 aur
  mobile 390): home ur / en / ar, programs, certificate, verify, guidelines, login, register (talash + teeno qadam),
  dashboard (fees / tayyar), test ka pehla safha.
- **Baad ke sudhaar (isi din, live dekh kar)**:
  1. **Analytics privacy** (commit `d8e8edb`): browser ke network mein dekha ke `send_page_view: false` ke bawajood Google ka
     tag pehla page_view khud bhejta tha — asal address ke saath, yani `/verify/KQ-…` par **certificate ka number Google ko
     ja raha tha** (aur har page dohra gina jata). Ab saaf address `gtag("set")` se config se pehle har hit par; live par
     tasdeeq: `/ur/verify/KQ-AAAA-BBBB-CCCC` par sirf ek page_view `dl=/ur/verify/result`, scroll bhi saaf, andar ke link par
     ek page_view aur `dr` saaf. Ye kamzori `21b9cf2` se `d8e8edb` ke deploy tak (~30 minute, 2026-12-21 18:31–19:00 PKT)
     live thi: us dauran jis ne bhi kisi certificate ka verify natija khola, us ka address (number samet) GA tak gaya hoga.
     Meri apni jaanch mein ghair-asli number `KQ-AAAA-BBBB-CCCC` gaya. (GA mein purana data mitana ho to Admin → Data
     deletion requests.)
  2. **Page ka wazan** (commit `afc9e10`): guilloche ke phool har page ke HTML mein do dafa jate the → ab ek file
     `public/kabiliq-guilloche.svg` (16 KB, saal bhar cache). Live home 441 KB → 352 KB (324 technologies ke saath).
  3. **AI sawal** (commit `afc9e10`): e2e mein do dafa level 5 ka test "13/15", "14/15 alag sawal bane" par ruka → har group
     se ek faltu sawal + narmi; dobara e2e do dafa 188/188 (level 5: 17s / 23s).
- **Live** (owner ki ijazat se): commits `21b9cf2`, `afc9e10`, `d8e8edb` (sab wideph), Vercel deploy kamyab. Live database mein
  `scripts/kabiliq-catalog/seed.ts --apply`: +12 programs, +323 technologies, DAE ki "Civil Technology" ka group / Arabic naam
  update — ab **13 programs, 324 technologies** (dobara chalane par "0 nayi, 324 pehle jaisi"). Koi delete nahi, migration nahi;
  maujood 2 students / 1 certificate ko haath nahi laga. www.kabiliq.com: `/` → 307 `/ur`; `/ur`, `/en`, `/ar`, programs,
  certificate, verify, privacy 200 aur naye design ke saath; `/api/ai-test/catalog` teeno zabanon mein 13 / 324 (medical 2);
  gtag `G-EKE9BSWJYM` load, `g/collect` 204.
- **Jo test nahi ho saka**: GA ki "Realtime" report (us ke liye wideph wala Chrome chahiye tha — auto mode ne browser badalne
  nahi diya; network mein hits 204 ke saath ja rahe hain); Arab mulk se asal request; asli phone ka camera.
- **Next step (owner)**: (1) Kal se Analytics mein data — Reports → Realtime / Pages. (2) Programs ke naam ek nazar dekh lein
  (Admin → Diploma / Technology) — Urdu / Arabic naam mere likhe hue hain. (3) Asli phone se ek test.


## Entry 16 — 2026-12-22 — Course outlines, doosri technology, test ke dauran zaban, admin ginti, hifazat, token ki bachat

- **Owner**: Analytics ka link; har course ka outline (sirf topics) likh kar website ka hissa banao aur likho ke test
  hamesha isi outline se hoga — level 2 mein "level 1 ke topics shamil", level 3 mein "level 1 + 2", isi tarah 4 / 5; AI
  inhi topics se random sawal banaye jo ratta lagane wala na kar sake, level ke saath mushkil; account / test ke baad
  kisi aur technology mein test ka option; test ke dauran zaban badalna; hacking se hifazat; AI tokens zaya na hon
  (magar performance na gire); sawalon ka "bank" — **pehle mashwara, ijazat ke baad lagana**. Darmiyan mein: admin mein
  Kabiliq review / payment aur courses ke naye sawalon ki ginti tab par + notification, kaam mukammal hone par ginti kam.
  Phir: "maximum agents lagao" — kaam agents mein baanta (neeche).
- **A. Admin ginti / notification**: `src/lib/admin-alerts.ts`, `api/admin/nav-counts`, `src/lib/admin-counts-client.ts`;
  `AdminNav` (Kabiliq + Courses tab par number), `AiTestAdminPanel` (tab address se, har tab par number), `PaymentsTab` /
  `AttemptsTab` (focus par dobara, khamosh reload), `admin/page.tsx` (har course par number). Alert: payment aaye / review
  ke liye test jama ho / course par naya sawal (`user-questions`, bot `queueBotQuestionForAdmin`); faisla, delete, jawab
  par ginti khud kam (student / course delete par foran `refreshAdminCounts`). Ghanti (bell) sirf office users / super
  admin ko (`notifyPermission`, office files nahi badli). "Moqa" dene par review wali slip khud reject **nahi** hoti
  (ho sakta hai student ne waqai fees di ho) — Payments mein hi rehti hai.
- **B. Doosri technology**: `state.ts` `examChangeMode` (change / new / locked); `api/ai-test/me/exam` (409
  `tradeUnavailable` / `examLocked`, mode lock ke andar); dashboard: `ExamChooser` (`TradeFinder` + outline ka link), pass
  ke baad "naya test" card, purane certificates ki fehrist; `certificates.ts` snapshot attempt ki technology se,
  `getStudentCertificate` pehle aakhri pass test ka apna certificate; start route pichle papers sirf usi technology ke,
  aur lock ke baad dobara parhta hai ke beech mein shoba / level / zaban to nahi badli. **Admin ka "dobara test band"
  ab locked** — student khud naya test nahi khol sakta (pehle khol sakta tha), admin khole.
- **C. Test ke dauran zaban**: `question-translate.ts` — short ek hissa + MCQ 6-6 ke hisse saath saath (level 5 bhi
  waqt mein), har hissa alag jancha aur ek dafa dobara; AI ko `S1` / `M1` aur options ke number wapas likhne hote hain —
  tarteeb badli to rad (warna ghalat jawab sahih / sahih ghalat ho jata); natija attempt ke JSON (`tr`) mein → wapas
  purani zaban par koi AI nahi. `api/ai-test/attempt/language`: fi attempt 4 AI daur ki hadd, ek hi waqt do request →
  ek hi AI call, row lock kar ke doosri zaban ka tarjuma mehfooz. `TestRunner` mein zaban ke button.
- **D. Course outlines**: catalog ki 324 technologies → **285 alag courses** (ek hi English naam = ek outline,
  `outline-key.ts`), har ek ke 5 levels, ur / en / ar, har level mein sirf **naye** topics (35–40 fi course).
  `scripts/kabiliq-outlines/generate.ts` (DeepSeek, ek course ek call; Windows par `rename` EPERM → 20 dafa 250 ms ke
  waqfe se dobara) + `check.ts` (285 / 285, invalid 0; ab ek level mein dohra topic bhi rad) + README. Data
  `src/lib/ai-test/outlines.json` (1.34 MB, sirf server par), `outlines.ts` / `outline-shape.ts`. Jaiza (agent): koi dohra /
  ghalat zaban nahi; sirf graphic-design level 2 ka ek Arabic topic dohra tha → theek. Level 5 ke ~23% topics nigrani /
  quality / management qisam ke (vocational "mahir" level ke liye theek; chahein to 9 courses dobara).
  Sawal: `questions.ts` prompt mein outline ke topics (~55% isi level, ~45% pichle levels), qaida 7–8 + `LEVEL_THINKING`.
  Pages: `/outline` (talash + programs → outline) aur `/outline/<key>` — ek column: hero (register + "tamam outlines" +
  shoba ek satar mein), "aap ka test hamesha isi outline se hoga" card, level par jane ke number, 5 level cards (3 column
  topics "N.i", sunehri patti "is mein level 1 … ke tamam topics bhi shamil"). 1280 × 559 Urdu par dekha (headless Chrome).
  Index ke qabil, sitemap (`/outline/*` 0.5), JSON-LD Breadcrumb + LearningResource. Link: programs ke chips, hidayat,
  home, footer, register form. Lughat: `outline` + `seo.outline*`, FAQ 12, naye `dashboard` / `test` / `err` alfaz.
- **Token ki bachat** (koi sakht had nahi): (1) "dohrana mat" fehrist — student ke apne purane sawal (sab) + doosron ke
  sirf 3 paper, **usi level + zaban** ke, zyada se zyada 30 (pehle 12 paper har level / zaban, 90 sawal har call mein);
  AI jaize ko sirf student ke apne sawal. (2) Prompt ki tarteeb DeepSeek prefix cache ke liye (qaide → technology →
  fehrist → is call ki cheezen, Variation code aakhir mein). (3) Jaize ka doosra daur sirf badle hue sawal. (4) Reload /
  doosre tab se do dafa "start" → ek hi paper (`papersInFlight`). (5) Tarjuma hisson mein, fi zaban ek dafa. (6)
  `extractJsonObject` balanced-brace fallback. (7) Bot: chhote "samajh" / aam jawab wale calls mein reasoning band
  (500 token ka budget reasoning mein khatam ho jata tha); har AI call ka `[ai-usage]` log (sirf ginti). Andaza: level 1
  par ~10–17k, level 5 par ~25–35k token kam (Urdu / Arabic mein ~2×). E2E mein raftar: level 2 sawal 18.7s → 8.2s, zaban
  badalna 9.0s → 3.4s, level 5 18.6s → 9.8s.
- **E. Hifazat**: global headers (`next.config.ts`); `src/lib/csrf.ts` (doosri site se `/api` write → 403); `rate-limit.ts`
  (memory; check ke foran baad ginti, kamyabi par `releaseAttempt`, memory bhare to purani aadhi chabiyan) — student
  login (email 8 / IP 60 fi 15 min, sirf nakaam, email ≤ 160), register (IP 40 / ghanta), discount (15 ghalat / 30 min),
  admin login (email 6 / IP 20), bot chat (IP 90 + visitor 30 / 10 min), course sawal (IP 30 / ghanta), visitors track
  (IP 120 / 10 min); dummy bcrypt; `file-sniff.ts` (slip bytes se; recording whitelist); admin slip / chunk nosniff; SVG
  sandbox CSP (`img-src data:`); domain-check sirf public naam (`0x…` / adad wala aakhri hissa bhi rad, redirect khud
  follow nahi). **Agents ke jaize se**: sub-admin `admins:write` se apne aap ko har ikhtiyar (office samait) de sakta tha →
  ab sirf apne wale, office kabhi nahi, apna role nahi, bare ko edit / delete nahi (`api/admin/users`); JWT ka "fallback"
  secret → `src/lib/jwt-secret.ts` (Vercel par secret na ho to session hi nahi; sirf HS256); draft course ke sawal /
  samples sirf admin ko; bot ki andar wali hidayat (`botSystemNote`) public page / `/api/settings` mein nahi; **Next.js
  15.5.19 → 15.5.31** (critical advisory); pdf.js advisory sirf viewer scripting par — hum canvas par banate hain (asar
  nahi); `.gitignore` har `.env*`. `03_SEO_DESIGN.md` §9.2–9.3.
- **Agents** (owner ke kehne par): 6 jaiza / masauda (3 code review, outline data, sawal bank ka mashwara, yeh log) → 4
  theek karne wale (har ek ki alag files) → 4 aur jaiza (poore project ke API, packages / secrets, AI tokens, theek kiye kaam
  ka doosra jaiza) → 4 aur theek karne wale (Kabiliq tokens, bot tokens, admin ikhtiyarat, draft / track / settings).
  Main ne har nateeja parh kar lagaya; ek tabdeeli wapas li ("Moqa" par slip khud reject).
- **Sawalon ka bank — sirf mashwara, lagaya NAHI** (owner ki ijazat ka intezar): naya table (migration chahiye) —
  technology + level + zaban + topic; har paper ~60% bank ke na-dekhe sawal + ~40% naye AI sawal (kabhi 25% se kam naye
  nahi); ek student ko kabhi dohra sawal nahi; ~40 dafa istemal / leak / sab ke sahih ya sab ke ghalat → retire; MCQ ke
  options har student ke liye alag tarteeb; tarjume bhi bank mein; bank test ke waqt se bahar bharna. Option A (owner ka
  saada), B (mashwara — 2 qadam, pehle MCQ), C (table ke baghair, sirf chhoti fehrist — yeh hissa ab lag chuka).
- **Koi migration nahi.** Live database mein koi tabdeeli nahi.
- **Test**: tsc / lint saaf; logic **271/271**; `next build` 0; e2e **217/217** (local Postgres + asal AI key, 141s).
  Raste ki ghaltiyan: domain ki IP pabandi ne e2e ka `127.0.0.1` roka → sirf domain-check mein; AI ne JSON ke baad matn
  diya → balanced-brace; `isEvalSupported` pdf.js 5 mein nahi (build fail) → hata diya (advisory par asar hi nahi).
  Mashine par memory kam (~1 GB) hone se Chrome ke tab so jate the → screenshots headless Chrome se.
- **Live** (commit `379898d`, wideph, push → Vercel ~3 min mein live): www.kabiliq.com par `/ur/outline`,
  `/ur|en|ar/outline/civil-technology`, home, programs, hidayat, FAQ, verify, sitemap — sab 200; outline page par "aap ka
  test hamesha isi outline se hoga", "is mein level 1 ke tamam topics bhi shamil", `level-1…5`, LearningResource JSON-LD,
  `index, follow`; sitemap mein 285 outline × 3 zabanen; headers (CSP frame-ancestors, HSTS, nosniff, X-Frame-Options,
  Permissions-Policy) maujood; doosri site se POST → 403. Main site **alfarooq-services.vercel.app**: home / courses /
  settings / bot config / admin 200, `/api/courses?admin=true` → `private, no-store`, public `/api/settings` mein
  `botSystemNote` khali, CSRF 403. Vercel (wideph Chrome) par `JWT_SECRET` Production + Preview dono mein maujood.
  Note: `alfarooq.vercel.app` hamara domain nahi (wahan har route 500 — kisi aur ka project); pehle ghalat Chrome (zaati
  account) khula tha — owner ke kehne par `switch_browser` se "wideph" chuna.
- **Analytics ka link**: https://analytics.google.com/analytics/web/#/a421657794p571114119/reports/intelligenthome
  (property "kabiliq.com", `G-EKE9BSWJYM`).
- **Next step (owner)**: (1) Sawalon ke bank par jawab (A / B / C) — ijazat ho to table + migration (live par bhi ijazat se).
  (2) Pakki rate limit ke liye database wali had ya Vercel Firewall ka rule (abhi har instance ki memory). (3) Vercel par
  `JWT_SECRET` maujood rehna lazmi (hata diya to login band) — abhi maujood hai. (4) pdf.js 6.x (bara version) baad mein. (5)
  Office ke uploads ki file qisam (office module — wahan ke qaide se).
