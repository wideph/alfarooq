# Kabiliq Test — SEO + design (2026-12-20)

Owner: "is ke SEO ki tamam tarteeb karo", "design — khas tor par Urdu — aisa ho ke har banda kahe
wao, jaise kisi international idare ki website", aur "international standard ke liye mujhe kya karna
chahiye" (jawab: §4). Pehle ke faisle: `02_KABILIQ_UPGRADE.md`.

## 1. SEO

| Cheez | Kaise | File |
|-------|-------|------|
| Har zaban ka apna address | Urdu `/ur`, English `/en`, Arabic `/ar` (+ wahi page: `/en/verify`…). Main domain par `/kabiliq/en/...`. **Bina zaban ka address (`/`, `/verify/KQ-…`) "auto"** → 307 us zaban par: visitor ki khud chuni zaban (cookie `kq_lang`), warna mulk (§6). Zaban wale address kabhi redirect nahi hote. | `src/middleware.ts` (`portalPage`), `src/lib/ai-test/locale-path.ts` |
| Zaban kahan se | Pages: header `x-kq-lang` (URL); API: jis page se request aayi us ka address (Referer), warna cookie. Links: `getPortalBase()` / `usePortalHref()` zaban ka prefix khud lagate hain. Switcher asal `<a href>` (poora page naye address par; click par cookie); test ke dauran chhupa. | `i18n-server.ts`, `portal-server.ts`, `portal/PortalProvider.tsx`, `portal/LanguageSwitcher.tsx` |
| Canonical + hreflang | Index hone wale pages par canonical (apna zaban wala address) aur `ur` / `en` / `ar` / `x-default` (= bina zaban ka "auto" address). Origin = request ka host (kabiliq.com → Vercel www par bhejta hai, is liye canonical www). | `src/lib/ai-test/seo.ts` (`portalMetadata`) |
| Index kya hota hai | Sirf test domain par: home, `/programs`, `/certificate`, `/guidelines`, `/faq`, verify form, privacy (teeno zabanen) — ek hi list `PORTAL_INDEXABLE_PATHS`. Baqi (login, register, dashboard, test, verify natije) `noindex` (header + meta). Main domain ka `/kabiliq` hamesha noindex. | `locale-path.ts`, middleware, `seo.ts` |
| robots.txt / sitemap.xml | Test domain ki apni (pehle main website ki aati thi). Sitemap: 7 pages × 3 zabanen (21) + hreflang. | `src/app/ai-test/robots.txt/route.ts`, `sitemap.xml/route.ts`, middleware `PORTAL_ROOT_FILES` |
| Title / description | Har zaban ka alag (`t.seo.*`); title ≤ 65, description ≤ 200 huroof (test mein check). | `i18n/{en,ur,ar}.ts` |
| Share card | Open Graph + Twitter `summary_large_image`; tasveer `/og-image.png` (1200×630, `next/og`, sirf Latin huroof). | `src/app/ai-test/og-image.png/route.tsx` |
| Structured data | Home: `Organization` (+ logo, rabte ka email / `ContactPoint`), `WebSite`. `/faq`: `FAQPage`. Andar ke pages: `BreadcrumbList`. | `page.tsx`, `faq/page.tsx`, `seo.ts` (`breadcrumbLd`) |
| Icons / manifest | SVG icon + PNG `/icon/{48,96,180,192,512}` + `/manifest.webmanifest`, theme colour navy. | `icon/[size]/route.tsx`, `manifest.webmanifest/route.ts` |
| `<html lang>` | Root layout ka `lang="ur"`; portal ek chhoti script se apni zaban lagata hai. | `src/app/ai-test/layout.tsx` |
| Search Console | DNS (TXT) tasdeeq behtar. Meta tag chahiye to Vercel env: `KABILIQ_GOOGLE_SITE_VERIFICATION`, `KABILIQ_BING_SITE_VERIFICATION`. | layout `generateMetadata` |
| Mawaad | Home par naye hisse (Kyun Kabiliq, levels, programs, certificate, FAQ) — asal, crawl hone wala matn teeno zabanon mein; `/privacy` page. | `page.tsx`, `privacy/page.tsx` |

## 2. Design

- **Urdu**: surkhiyan + parhne ka matn **Noto Nastaliq Urdu** (variable 400–700: surkhi 700, chhoti
  surkhi 600) — `.kq-display`, `.kq-prose`, `.kq-lead`; buttons / forms / labels Noto Sans Arabic.
  Nastaliq ke liye line-height 2–2.3, `letter-spacing: 0` (huroof na tootein).
- **Arabic**: surkhiyan **Noto Kufi Arabic**; **English**: Inter (tight tracking).
- Size ki classes `kq-h1 / kq-h2 / kq-h3 / kq-lead` (har zaban ka apna clamp). Ye styles Tailwind
  layers se bahar hain → `kq-display` ke saath `text-*` / `leading-*` na lagayein.
- Home: hero (naqsh + roshni, certificate ki jhalak, float animation), khususiyaat ki patti, Kyun
  Kabiliq (6), Tareeqa (4 qadam), Levels (DB se), Programs (DB se), Certificate (asal renderer ka
  namoona, "SAMPLE" mohr, lazy), Hidayat (admin), FAQ (accordion), aakhri dawat; gehra footer.
- Header: anchors (lg+), verify, zaban, Log in + Register. Verify page: hero + card.
- Motion: `kq-rise` (load), `kq-reveal` (scroll, sirf jahan `animation-timeline` ho), `kq-float`;
  `prefers-reduced-motion` par band.
- Urdu matn: "سرکاری اکاؤنٹ" → "مقررہ اکاؤنٹ" (sarkari = hukoomat ka — ghalat tasur).
- Hidayat `dir="auto"` nahi (Kabiliq se shuru hone wali Urdu line ulti ho jati thi) — huroof dekh kar.

## 3. Privacy page (`/privacy`)

Sirf wahi likha hai jo system waqai karta hai (code se tasdeeq shuda): kya maloomat li jati hain,
password hash, recording natije ke baad delete, verify page par kya dikhta hai, sirf 2 cookies
(session + zaban), kaun dekhta hai, durusti / delete ke liye email (Settings ka reset email).
**Owner / wakeel ek dafa parh lein**; matn badlein to `UPDATED_AT` bhi.

## 3a. 2026-12-20 (baad mein): shanakht, sawalon ka mayaar, certificate, search engines

- **Shanakhti card camera par (lazmi)**: `TestRunner` mein naya marhala `idcheck` — notice ke baad, sawalon se
  pehle; 10 second ka timer, bari tasveer + card ka khaka; event `{type:"id"}` recording mein (har hisse /
  dobara judne par). Zikr: home (hidayat ke upar callout + FAQ + qadam 3), register, dashboard (Click to Test
  ke upar), test ki tayyari, privacy. Admin review: "Card dekhein" jump + Pass ke liye lazmi checkbox
  (`decide` API `idChecked: true` ke baghair Pass nahi). Koi schema tabdeeli nahi.
- **Sawalon ke sakht qaide** (`questions.ts`): sirf Pakistani nisab (board / TEVTA / NAVTTC, kitabein, workshop),
  ek wazeh sahi jawab, MCQ 4 options (all / none of the above mana), har sawal alag sub-topic, `FOCUS_ANGLES`
  se har paper ka alag zor. Pichle sawal: student ke apne 10 paper + isi technology ke doosre students ke
  12 haliya paper (hadd 90) — lafz ba lafz dohraya sawal code mein bhi nikalta hai.
- **AI ka jaiza** (`buildReviewPrompt` / `parseReview` / `reviewAndFix`): banne ke baad "chief examiner" AI
  har sawal parakhta hai (ghalat / be-maani / nisab se bahar / level se bahar / zaban / dohraya); MCQ khud hal
  kar ke jawab milata hai. Radd → naya sawal → dobara jaiza (waqt ho to). Nakaam ho to test rukta nahi.
  Khulasa attempt ke `aiModel` mein ("… · AI jaiza: 23 sawal check, 2 radd, 2 badle") aur AI check modal mein
  radd ki wajah ke saath. Waqt: level 2 ≈ 17s, level 5 ≈ 35s (60s ki hadd ke andar; kam waqt ho to jaiza chhor
  deta hai).
- **Certificate ka naya design** (`certificate/draw.ts`): pehlu mein gehri patti (sitaron ka jaal, nishan,
  sunehri mohr + fite, safed tile par QR), kaghaz par bara unwan (English do satron mein), naam gehri
  Nastaliq / Amiri / Cormorant, guilloche + lehron ki security patti, sunehri frame + microtext; Urdu / Arabic
  mein patti daayen (aaina). Number / QR / PDF link wahi.
- **Search engines** (Chrome, `wideph` account): Google Search Console — Domain property `kabiliq.com` (Vercel
  DNS mein TXT) verified + sitemap jama; Bing Webmaster — `https://www.kabiliq.com` (CNAME) verified + sitemap
  jama. DNS records Vercel → Domains → kabiliq.com mein hain — **delete na karein** (tasdeeq khatam ho jati hai).

## 4. Owner ke karne ke kaam (international standard)

Code se bahar ki cheezen — tafseel Entry 11 aur owner ko diye gaye jawab mein:
Search Console + Bing mein domain add aur sitemap jama; idare ki pehchan (qanooni naam, pata,
rabta, About); Terms + refund policy (wakeel); test ka fanni mayaar (pass ka likha hua paimana,
do examiner, sawalon ki jaanch); shanakht ki tasdeeq (CNIC); idaron se tasleem / MoU; apna email
(`@kabiliq.com`); `kabiliq.com` → `www` ek hi rakhna.

## 5. 2026-12-20: naya nishan, naqsh, certificate v3, mobile, technical + medical

- **Nishan (logo)**: chhe-kona hata diya → gol kinaron wala navy → teal tile, safed "K", upar sunehri "✓" nishan.
  Ek hi paimaish (`portal/Logo.tsx`: `LOGO_TILE`, `LOGO_K_PATH`, `LOGO_BADGE`, `LOGO_CHECK_PATH`) favicon
  (`public/kabiliq-icon.svg`), PNG icons, share image aur certificate (canvas) mein.
- **Naqsh**: 8 kona sitaron ki jagah lehron ki guth (`.kq-pattern`, layout) — hero, footer, certificate hissa,
  CTA, verify. Certificate ki patti par bhi sitaron ki jagah behti lehrein; mohr ka kinara nokdaar nahi, lehrdar.
- **Certificate v3** (`certificate/draw.ts`): kaghaz ke gird guilloche frame + konon ke phool, upar kone mein
  serial ("No. KQ-…"), English naam tirchha (Cormorant italic), neeche tareekh | idare ki gol mohr
  ("AUTHORISED ISSUE") | number, aur bareek ibarat (`cert.disclaimer`): qabiliyat ki jaanch hai, license nahi.
- **Hero ka certificate**: asal design ki choti HTML shakl (cqw units — har screen par wahi tanasub), mobile par
  bhi dikhta hai.
- **Technical + medical**: tamam matn (eyebrow, subtitle, footer, SEO, Kyun Kabiliq, FAQ) aur AI ke prompts mein
  medical / allied-health bhi; labels "Field / technology". **Disclaimer** (medical certificate license / qanooni
  practice ke liye nahi): home (certificate hisse ke neeche box + FAQ), footer, verify natija, dashboard ka
  certificate card, aur khud certificate par.
- **Mobile**: test mein apni tasveer ab upar chipki hui patti (sawal nahi dhakti), screen wake-lock (test ke
  dauran phone ki screen band nahi hoti), hero ka eyebrow chhota; 390px par ur / en / ar mein home, register,
  dashboard, verify — koi cheez screen se bahar nahi. Recorder iPhone (mp4) aur Android (webm) dono ke liye.

## 6. 2026-12-20 (raat): naya design + saada dhancha, mulk ke hisaab se zaban, Google mein nishan

Owner: "design ko super duper karo — top skill testing websites se behtar; itna aasaan ke pehli nazar mein samajh aa
jaye; jo cheez home par bojh ho usay alag page par le jao". Saath: medical wali line sirf medical diploma par; levels ki
wazahati line har jagah se khatam; purana record delete mein sirf recording + sawal / jawab; Google mein logo aur dilkash
title / description; mulk ke hisaab se zaban (certificate ki jaanch bhi); Google Analytics ka poocha.

### 6.1 Dhancha (kaun si cheez kahan)

| Page | Kya hai | File |
|------|---------|------|
| Home `/` | 6 hisse, har ek ki ek baat: hero (kya hai + do raaste: "Registration shuru karein" / "Certificate ki tasdeeq") → 4 qadam + "test ke din kya chahiye" → certificate ka namoona + wahin tasdeeq ka khana → programs + levels (mukhtasar) → Kyun Kabiliq → 5 sawal → dawat. Mobile par neeche chipka hua button (thora scroll ke baad). | `src/app/ai-test/page.tsx` |
| `/guidelines` | **Hidayat** (admin ki likhi) + shanakhti card + test ke din ki zarooriyat → "Maine parh li — aage barhein" (register). Home ka "Registration shuru karein" yahin lata hai. | `guidelines/page.tsx` |
| `/programs` | Tamam programs (Technical / Medical alag) + 5 levels (bari screen par seerhi, mobile par satrein). | `programs/page.tsx` |
| `/certificate` | Asal renderer ka namoona (teeno zabanon ke button), certificate par kya darj hota hai, tasdeeq ke 3 qadam + form, medical ki wazahat. | `certificate/page.tsx`, `portal/SampleShowcase.tsx` |
| `/faq` | Tamam 10 sawal (home par sirf 5) + rabte ka email + `FAQPage` JSON-LD. | `faq/page.tsx` |

Header: Tareeqa (home ka hissa) · Programs · Certificate · Sawalat · tasdeeq · zaban · Log in / Register. Mobile /
tablet par ek "menu" button (bare links, buttons, zabanen). Test (`/test`) ke dauran sirf nishan — links, logout aur
footer chhup jate hain (`HideDuringTest`).

### 6.2 Design system

- `portal/css.ts` (`PORTAL_CSS`, layout ke `<style>` mein — Tailwind layers se bahar): type scale `kq-h1 / kq-hpage /
  kq-h2 / kq-h3`, `kq-lead`, `kq-prose`, `kq-num`; naqsh `kq-pattern` (safed) / `kq-pattern-ink` (navy) / `kq-dots`;
  saye `kq-shadow`, `kq-shadow-lg`; **`kq-btn-brand`** (logo wala navy → teal, hover par rang sarakta hai); harkat
  `kq-rise`, `kq-reveal`, `kq-float`, `kq-sheet`, header ka saya aur mobile button scroll ke saath
  (`animation-timeline`, jahan browser de); `prefers-reduced-motion` par sab band.
- `portal/styles.ts`: `WRAP` (76rem), gol (pill) buttons — `primaryLinkClass`, `secondaryLinkClass`, gehre pas-manzar ke
  `onDark*`, `inputClass`, `cardClass`.
- English surkhiyan ab **Fraunces** (serif, `--font-kq-serif`) — certificate jaisa bawaqar; Urdu Nastaliq, Arabic Kufi wahi.
- Hero roshan (pehle gehra navy tha): surkhi ka pehla jumla navy, doosra teal (admin ka likha matn bhi `splitHeadline`
  se), tasveer `portal/HeroVisual.tsx` — certificate + phone par camera wala test + "tasdeeq shuda" + teen zabanen
  (sab HTML / CSS, cqw units).
- Mushtarka hisse `portal/marketing.tsx` (SectionHeading, PageHero, CtaBand, FaqList, LevelRows, LevelStairs,
  ProgramCard, IdCallout, NeedList, MedicalNote, MoreLink); header ke client hisse `portal/SiteNav.tsx`.
- Login / register: bari screen par saath gehra panel (`AuthShell` + `portal/AuthAside.tsx`; register ke 3 qadam wahin).
  Dashboard: gehra header (naam), maloomat ke khaane, lakeer wali timeline. Level chunna: mobile par satrein, bari
  screen par khaane (`LevelPicker`).

### 6.3 Mulk ke hisaab se zaban

- `locale-path.ts`: `localeForCountry` (PK → ur; Arab League ke 22 mumalik → ar; baqi → en), `pickAutoLocale`
  (1. cookie `kq_lang` = visitor ki **khud chuni** zaban, 2. mulk — Vercel ka header `x-vercel-ip-country`,
  3. browser ki zaban, 4. Urdu).
- Middleware: bina zaban ka address → 307 `/<zaban>/...` (`Cache-Control: no-store`). Certificate ke QR / verify links
  bina zaban ke hain (`https://kabiliq.com/verify/KQ-…`) — is liye **certificate ki jaanch bhi usi mulk ki zaban mein
  khulti hai**. `/ur/...`, `/en/...`, `/ar/...` kabhi redirect nahi hote (search engine teeno ko alag parhta hai;
  `x-default` = bina zaban ka address).
- Cookie ab sirf visitor ke chunne par lagti hai (zaban ka button / mashware ki patti) — pehle har page khud laga deta tha.
- Google ke natije se kisi doosri zaban ke page par aane wale ko upar halki patti: "یہ ویب سائٹ اردو میں دیکھیں"
  (`LanguageSuggestion`; mulk ki zaban ≠ page ki zaban aur cookie na ho). Band karne par dobara nahi aati.

### 6.4 Google mein nishan aur dilkash natije

- Nishan: `<link rel="icon">` pehle 48 / 96 / 192 PNG, aakhir mein SVG (Google ki favicon fehrist mein SVG nahi);
  `/favicon.ico` test domain par Kabiliq ka (pehle main website ka aata tha); `/icon/<size>` par ab zaban ka redirect
  ya `noindex` nahi (Google sirf crawl / index ho sakne wali tasveer dikhata hai). Google ki hidayat: home page
  redirect kare to woh redirect ke peeche wale page ka nishan leta hai; dikhne mein "chand din se chand hafte".
- `Organization` JSON-LD (home): `logo` (512 × 512 PNG ka address), `alternateName`, aur **rabte ka email +
  `ContactPoint`** (Settings ka reset email — wahi jo privacy / FAQ par dikhta hai). Google ke Rich Results Test se
  tasdeeq: rabte ki maloomat ke baghair woh is item ko ginta hi nahi ("No items detected"); in ke saath
  "Organization — 1 valid item". `/faq` par test "Breadcrumbs — 1 valid" dikhata hai (FAQ ke rich results Google
  ab sirf sarkari / sehat ki sites ko deta hai — markup phir bhi durust hai).
- Title / description teeno zabanon mein naye (`i18n/*.ts` → `seo`): har page ka apna, title ≤ 65, description ≤ 200
  huroof (logic test). Kaun si zaban ka natija dikhe — ye Google khud hreflang se karta hai (Urdu / Arabic / English).
- Andar ke pages par `BreadcrumbList`, `/faq` par `FAQPage`.
- **Google Analytics** abhi chalu nahi. Code tayyar: Vercel env `KABILIQ_GA_ID=G-…` lagate hi (sirf test domain par)
  chalu, aur privacy page ka cookies wala jumla khud badal jata hai (`analyticsId`, `privacy.analytics`).

### 6.5 Medical / technical, levels, purana record

- **Shoba**: `AiTestDiplomaType.i18n` JSON ke andar `field: "medical"` (technical = key nahi) — koi migration nahi
  (`content.ts`: `readProgramField`, `withProgramField`). Admin → Diploma / Technology: naya diploma banate waqt aur
  "Naam / shoba" mein Technical / Medical. Certificate jari hote waqt shoba us ke snapshot (`AiTestCertificate.i18n`)
  mein → `CertificateView.medical`.
- "Ye certificate license … nahi" wali line ab **sirf medical diploma** ke certificate (tasveer / PDF), verify natije aur
  dashboard par; technical par nahi. Ibarat bhi medical ke mutabiq. Footer / FAQ / `/certificate` / `/programs` par
  medical ki aam wazahat. Diploma ka shoba baad mein badlein to purane certificates par "Details refresh".
- **Levels**: level ke neeche wali wazahati line (`studentNote`) student ko kahin nahi dikhti aur admin Levels tab se bhi
  hata di; DB ka column reh gaya (istemal nahi hota). Cards par ab level ka lafz (`splitLevelName`), mushkil ke nishan
  aur sawalon ki tadaad.
- **Purana record delete** (`attempts/purge`): ab sirf recording (files + rows) aur sawal / jawab / waqt ke nishan saaf
  hote hain; test ka khulasa (student, level, tareekh, score, natija, wajah), students, payments aur certificates
  mehfooz. Jari test nahi chhere jate. Saaf ho chuka test = `shortQuestions` aur `mcqs` dono `[]` (alag column nahi);
  admin ke review mein us ki jagah ek note.

### 6.6 Test domain par main website dikhne ka masla (Google ke test se pakra gaya)

- **Kya hua**: deploy ke foran baad Google ke Rich Results Test ne `https://www.kabiliq.com/` par Kabiliq ki jagah
  main website ("Alfarooq Services") ka page dekha. Wajah: middleware portal ka domain `/api/ai-test/host` se poochta
  hai; thande (cold) isolate par — naya deploy, ya jis ilaqe (misal America) se der tak koi na aaya ho — sirf 2.5s
  intezar tha, jawab der se aata to domain "khali" maan kar 15–60s tak main website dikhti rehti. Kam traffic wali site
  par Google ka crawler aksar isi haal mein aata hai — yani kabiliq.com ke naam par ghalat matn index ho sakta tha.
- **Ilaaj** (`src/lib/ai-test/test-host.ts`, `next.config.ts`, `api/ai-test/host`):
  1. Domain **build ke waqt** database se parh kar deploy ke andar rakh diya jata hai (`KABILIQ_BAKED_HOST`, sirf
     Vercel ke production build par; database na mile to khali — build nahi rukta). Thande isolate ki pehli hi request
     par sahi website; taaza jawab peeche se.
  2. Koi jawab maloom na ho to 8s tak intezar (pehle 2.5s).
  3. Nakaami yaad nahi rakhi jati: 2s baad phir poori koshish (pehle 15–60s tak "khali" chalta tha).
  4. `/api/ai-test/host` ka CDN: 30s taaza + 10 minute purana-magar-foran (pehle 15s + 30s).
- Portal ke jawab par header `x-kq-baked: 1` = is deploy mein build wala domain maujood hai (jaanch ke liye:
  `curl -sI https://www.kabiliq.com/ur`).
- Admin domain badle to naya domain ~1 minute mein lag jata hai; magar thande isolate ki pehli request purane (build
  wale) domain par ja sakti hai — **domain badalne ke baad ek dafa redeploy** kar dein.

## 7. 2026-12-20 / 21: naya roop — "security document" (sanad / currency note jaisa)

Owner: "is design se bilkul mutmain nahi hun… har koshish mein kuch kharab karte ho… wow factor… most premium, easy to
use, mobile friendly, unique… apni behtareen designing bana do."

### 7.1 Kya ghalat tha (dekh kar pakra gaya)

- Owner ki screen **1280 × ~500–560** hai (1920 × 1080 par 150% scaling). Pichla hero is oonchai mein poora nahi aata tha:
  surkhi poori screen le leti, button aur tasveer neeche kat jate. Ab **har hissa isi oonchai ke hisaab se** bana hai
  (surkhiyon ka size `min(vw, vh)` se — `.kq-h1 / .kq-hpage / .kq-h2`), hero ka button + talash pehli screen par.
- Roop aam "SaaS template" jaisa tha (safed / sleti card, navy + teal). Koi apni pehchan nahi.

### 7.2 Simt (ek hi baat, har jagah)

Kabiliq **sanad** deta hai aur us ki **tasdeeq** karata hai — is liye poori website ek "security document" ki tarah:
currency note / passport / sanad wali **bareek lakeeron ki guth (guilloche)**, **sunehri mohr**, gehra **ink** rang aur
haathi-daant **kaghaz**. (Pakistani note par bhi yahi hota hai: Nastaliq + guilloche — owner ke "اصل قدر" wale jumle se juda hua.)

| Cheez | Kaise | File |
|-------|-------|------|
| Guilloche phool, mohr, bareek tehreer | Hisaab se banta SVG (`portal/guilloche-paths.ts`). Bare phool **ek file** `public/kabiliq-guilloche.svg` (16 KB, saal bhar cache, address mein `v`) — `<use href="…svg?v=…#kq-rosette">`; pehle har page ke HTML mein dohraye jate the (~170 KB faltu). File `npx tsx scripts/kabiliq-guilloche.ts` se banti hai — naqsh badlein to dobara chalayein (logic test yaad dilata hai). Mohr ke chhote hisse layout mein ek dafa; rang `currentColor` | `portal/guilloche.tsx` (`GuillocheDefs`, `Rosette`, `Seal`, `Microtext`), `guilloche-paths.ts`, `guilloche-url.ts` |
| Rang | ink `#06111F` · navy `#0B1F3A` · teal `#0F766E` · gold `#E3B755` · kaghaz `#FAF8F3` / `#F2EDE1` · lakeer `#E4DDCC` | `portal/css.ts` (`.kq-root` ke variables), `portal/styles.ts` |
| Khat | English surkhi **Cormorant Garamond**, labels **Cinzel** / **DM Mono** — wahi jo certificate par hain; Urdu Nastaliq, Arabic Kufi (pehle jaise) | `portal/fonts.ts`, `certificate/fonts.ts` |
| Gehre hisse | `.kq-ink` (roshni + halka dana); us par sunehri button `.kq-btn-gold`, sunehri matn `.kq-gold-text` (foil ki chamak) | `portal/css.ts` |
| Chhoti nishaniyan | `.kq-marks` (card ke konon ke nishan), `.kq-braid` (lehron ki patti), `.kq-label` (chhota unwan — zaban ke mutabiq), `.kq-num` (bare hindse) | `portal/css.ts` |

**Yaad rakhein**: `.kq-ink` khud `position: relative` hai — is par `sticky` / `absolute` na lagayein (bahar ek wrapper).
`kq-rise` (animation) wala hissa apna "stacking context" banata hai — us ke andar se bahar nikalne wali cheez (talash ki
fehrist) ke liye wrapper par `relative z-20`.

### 7.3 Pages

| Page | Naya kya | File |
|------|----------|------|
| Header / footer | Hamesha gehra (ink), sunehri "Register" / "Mera account"; footer mein guilloche + bareek tehreer | `layout.tsx`, `portal/SiteNav.tsx`, `LanguageSwitcher.tsx` |
| Home | Hero: safed + sunehri surkhi, do button, **apna shoba talash karein**, manzar (3D sanad jo "utarti" hai, mohr lagti hai, foil ki roshni, QR scan, phone par camera wala test — mouse ke saath halki gehrai); ginti ki patti (programs / technologies / levels / zabanen); shobon ki chalti patti; 4 qadam; programs ki fehrist + talash; **levels = paanch "note"** (har level ka apna rang, bara hindsa, seerhi ki tarah buland; maahir siyah + sunehri); sanad ka asal namoona (teeno zabanen) + tasdeeq; Kyun Kabiliq; sawal; dawat (mohr ke saath) | `page.tsx`, `portal/HeroVisual.tsx`, `portal/Motion.tsx`, `portal/marketing.tsx` |
| `/programs` | Khulne wali fehrist (13 programs), shobe ke tabs, naam ka filter, zeli group; har technology par tap → hidayat → register (wahi chuni hui) | `programs/page.tsx`, `portal/ProgramExplorer.tsx` |
| `/certificate` | Sar mein hi asal namoona (teeno zabanen) | `certificate/page.tsx`, `portal/SampleShowcase.tsx` |
| `/verify` | Gehra sar + mohr; form ka card kinare par "latka" hua. Natija: valid = gehra sabz + mohr | `verify/page.tsx`, `verify/[code]/page.tsx` |
| `/guidelines`, `/faq`, `/privacy` | Naya sar (`PageHero`), kaghaz jaise card | apne apne `page.tsx` |
| Login / register | Saath gehra panel (guilloche); register mein **shobe ki talash** + program / technology ki fehrist (zeli group ke saath) | `portal/ui.tsx` (`AuthShell`), `AuthAside.tsx`, `RegisterForm.tsx` |
| Dashboard / test | Naye rang; dashboard ka sar `.kq-ink` + guilloche | `StudentDashboard.tsx`, `TestRunner.tsx` |

Harkat sab CSS se (`transform` / `opacity`), `prefers-reduced-motion` par band; JavaScript ke baghair bhi page poora hai
(ginti asal number hi likhti hai, phir screen par aate hi 0 se barhti hai — `CountUp`).

### 7.4 "Apna shoba talash karein"

- `portal/TradeFinder.tsx` (hero, home ka programs hissa, `/programs`): likhte hi tamam technologies mein talash — Urdu /
  English / Arabic kisi bhi zaban mein ("lab" likhne se "میڈیکل لیبارٹری ٹیکنیشن"). Fehrist `/api/ai-test/catalog?lang=…` se
  pehli dafa chhoone par aati hai (page halka rahe; CDN par 2 minute).
- Talash ka hisaab `src/lib/ai-test/search.ts` (Urdu / Arabic keyboard ke huroof barabar: ي = ی، ك = ک).
- Chunne par `/guidelines?trade=<id>` → "Aap ka shoba: …" → `/register?trade=<id>` (wahi technology pehle se chuni hui).

### 7.5 Jaanch

Browser mein dekh kar: 1280 × 503 (owner ki screen jaisi) par home (ur / en / ar), programs (fehrist khol kar), certificate,
verify, login, register (teeno qadam, talash), dashboard (fees / tayyar), test ka pehla safha; mobile 390 px par home (ur / en),
programs, certificate, verify, guidelines (ar). Koi cheez screen se bahar nahi (`.kq-root` par `overflow-x: clip`).

## 8. 2026-12-20 / 21: catalog (BBTE + BMFQ), Google Analytics

### 8.1 Catalog

Owner: "bbte.edu.pk ke courses mein se tamam categories aur un ki technologies add karo, aur bmfq.edu.pk se tamam medical trade."

- `scripts/kabiliq-catalog/data.ts`: **13 programs, 324 technologies** (BBTE 11 categories / 283; BMFQ 2 saal 27 + 1 saal 14),
  teeno zabanon ke naam. Kahan se, kaun se naam theek kiye — `scripts/kabiliq-catalog/README.md`.
- `scripts/kabiliq-catalog/seed.ts`: database mein dalta hai, bar bar chal sakta hai; maujood cheez nahi chherta, kuch delete nahi karta.
- **Zeli group** (DAE → "Civil and Construction" …): technology ke `i18n` mein har zaban ka `group` (`content.ts`:
  `TECHNOLOGY_I18N_FIELDS`, `pickGroup`) — koi migration nahi. Admin naam badle to group mehfooz.
- **BMFQ ke "Skills Taught"** har medical trade ke `aiTopics` mein → AI usi nisab par sawal banata hai.
- BMFQ ke dono programs ka shoba Medical (certificate par "license nahi" wali line); BBTE ke sab Technical.
- Admin → Diploma / Technology: ab har diploma ki technologies band rehti hain (fehrist lambi hai) + upar talash.

### 8.2 Google Analytics (GA4)

- Account **Kabiliq**, property **kabiliq.com**, stream `https://www.kabiliq.com` — Measurement ID `G-EKE9BSWJYM`
  (wideph Google account). Vercel (alfarooq project, Production) env: `KABILIQ_GA_ID`. Sirf asal domain par chalta hai.
- Report: <https://analytics.google.com/analytics/web/#/a421657794p571114119/reports/intelligenthome>
  (foran dekhne ke liye "Realtime"). Data 24–48 ghante mein poora aata hai.
- `portal/Analytics.tsx`: ishtihar ki ijazat hamesha "denied"; Europe (EEA / UK / CH) mein analytics cookie bhi "denied"
  (wahan cookie ke baghair ginti). **Certificate ka number kabhi Google ko nahi jata**: saaf address (`/verify/KQ-…` →
  `/verify/result`, query ke baghair, referrer bhi saaf — `src/lib/ai-test/analytics.ts`) `gtag("set", …)` se config se
  pehle har hit par lagta hai (page_view, scroll, clicks). Pehla page_view config ka apna; andar ke page badalne par hum
  khud bhejte hain. GA ki stream mein "Page changes based on browser history events" aur "Form interactions" band.
- **Sabaq (live network se pakra, 2026-12-21)**: `send_page_view: false` ke bawajood Google ka tag pehla page_view khud
  bhejta tha, browser ka asal address (number samet) le kar. Is liye page ke khane `set` se dene zaroori hain — sirf
  apne `event` mein dena kaafi nahi. Badlein to browser ke network mein `g/collect` ke `dl` / `dp` / `dr` dekh lein.
- Account banate waqt Google ke saath ghair zaroori data sharing (modeling, recommendations, technical support) band rakhi.
- Privacy page ka cookies wala jumla ab khud Analytics wala hai (`privacy.analytics`).

## 9. 2026-12-22: course outlines, doosra shoba, hifazat

### 9.1 Course outline pages (index hote hain)

- `/outline` (tamam outlines: talash + programs ki fehrist) aur `/outline/<key>` (misal `/ur/outline/civil-technology`) —
  `PORTAL_INDEXABLE_PATHS` mein `/outline`, aur `isPortalIndexablePath` `^/outline/[a-z0-9-]{1,120}$` ko bhi index manta hai.
- Sitemap: 8 pages + har **chalu** shobe ka outline (ek key ek dafa) × 3 zabanen (live par ~285 × 3), priority 0.5.
- Outline page: sar mein shoba, program, field; "Register for this field" (`/guidelines?trade=<id>`, nofollow) / login ho to
  account; baen taraf (lg) "test hamesha isi outline se" + teen nuqte (random sawal, ratta nahi, har level pichle levels
  samait) + levels ki chhalang; daen 5 level card (rangeen hindsa — `levelTone`, level ka naam admin wala, "naye topics"
  ginti, level 2 se sunehri patti "Level 1 … N-1 ke tamam topics bhi shamil"). JSON-LD: `BreadcrumbList` + `LearningResource`
  (har level `hasPart`, topics `teaches`) — `Course` nahi (Google ke "Course info" ke liye `offers` / `hasCourseInstance`
  zaroori, warna Search Console mein ghalati).
- Jo shoba chalu nahi (ya key ghalat) → 404 + noindex. `/outline?trade=<id>` → usi shobe ke outline par redirect
  (talash, register form ka "outline dekhein", dashboard).
- Links: `/programs` ke chips ab outline par (sab ke liye); home (programs + levels), footer, hidayat (chuna shoba ho to
  usi ka outline), register form (chune shobe ka outline — naye tab mein), dashboard ka chunao. FAQ mein 2 naye sawal
  ("test mein kya aata hai", "doosre shobe mein test").

### 9.2 Hifazati headers (poori site, `next.config.ts`)

`X-Frame-Options: SAMEORIGIN`, CSP `frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'`
(script / style par pabandi nahi — JSON-LD, Analytics aur Next ke inline scripts chalte rehte hain), `nosniff`,
`Referrer-Policy: strict-origin-when-cross-origin` (apni site ke andar poora Referer — `localeFromReferer` theek),
`Strict-Transport-Security: max-age=63072000`, `Permissions-Policy: camera=(self), microphone=(self)…` (test ka camera chalta
hai, doosri site ke iframe mein nahi).

### 9.3 Hifazat ka doosra daur (agents ka jaiza, wahi din)

- **Admin ikhtiyarat** (`api/admin/users`): sub-admin sirf woh ikhtiyar de sakta hai jo khud us ke paas hai (office wale
  kabhi nahi), apna role / ikhtiyar khud nahi badal sakta, apne se bare ikhtiyar wale ko edit / delete / password reset nahi.
- **JWT** (`src/lib/jwt-secret.ts`): Vercel par `JWT_SECRET` na ho to session banta / khulta hi nahi (pehle "fallback"
  secret se koi bhi admin token bana sakta tha); sirf HS256.
- **Draft course** ke sawal / samples sirf admin ko (`courses/[id]/questions`, `samples`); `visitors/track` par IP ki hadd
  (120 / 10 min) aur khaam error nahi; bot ki andar wali hidayat (`botSystemNote`) public page / API mein nahi.
- **Ghalat koshishon ki hadd**: koshish check ke foran baad ginti (beech mein `await` nahi — ek saath 500 request bhi hadd
  mein), kamyabi par `releaseAttempt`; memory bhare to sirf purani aadhi chabiyan hatti hain; mobile network (CGNAT) ke
  liye IP ki hadd ~3× (student login IP 60, register 40, bot chat IP 90 + visitor 30, course sawal 30); student login
  ka email 160 huroof tak.
- **Domain check**: `0x…` / adad wale aakhri hisse rad, redirect khud follow nahi (sirf apne domain / www / https).
- **Next.js 15.5.31** (critical advisory ka hal). pdf.js ki advisory sirf viewer ki scripting par — hum sirf canvas par
  page banate hain, is liye asar nahi; agla bara version (6.x) baad mein.
- `.gitignore`: har `.env*` (sirf `.env.example` commit).
