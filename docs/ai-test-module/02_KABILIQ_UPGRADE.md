# Kabiliq Test — international upgrade (2026-12-20)

Owner ki hidayat (khulasa): portal ka design "local / beginner" lagta hai → international standard;
test ka naam **AI Test → Kabiliq Test** (portal + admin, har jagah); student ko kahin mehsoos na ho
ke ye "sirf AI test" hai; kamyab student ko **certificate** (design hum karein), **PDF download**,
website par **verify**; poora log. Zabanen: portal pehle **Urdu** mein khule, **English / Arabic**
ka option; registration par category (diploma) + technology / trade ke saath **test ki zaban**
(Urdu / English / Arabic) — sawal usi zaban mein; certificate teeno zabanon mein (alag alag ya
ikattha) download — **certificate aur verification number ek hi**; verification page par bhi zaban
ka option. Owner: "jo cheez international standard mein rukawat lage badal do, bas batana kya
badla". Live: "test ke baad migration + push kar dena".

Ye file is upgrade ka plan + checklist hai. Module ke purane faisle `00_PLAN.md` mein; roz ka haal
`01_AGENT_LOG.md` (Entry 10 se).

## 1. Faisle

| # | Faisla | Kyun |
|---|--------|------|
| 1 | Brand **Kabiliq** (Latin wordmark) teeno zabanon mein; test ka naam: "Kabiliq Test" / "Kabiliq ٹیسٹ" / "اختبار Kabiliq". | Domain kabiliq.com; international brand Latin mein hi rehta hai. |
| 2 | Andar ke naam (`AiTest*` models, `/api/ai-test`, `src/**/ai-test`) wahi; **dikhne wale** raaste: main domain par `/kabiliq/...` (purana `/ai-test/...` → 308), admin `/admin/kabiliq` (purana → redirect). Test domain par raaste pehle jaise `/`, `/register`, `/verify/...`. | Live DB / API / storage keys chhede baghair naam badal jaye. |
| 3 | Zaban: cookie `kq_lang` = `ur` (default) / `en` / `ar`; header + footer mein switcher; `ur`/`ar` RTL, `en` LTR. Sab student texts + API errors teeno zabanon mein (`src/lib/ai-test/i18n/`). | Owner: pehle Urdu, phir English / Arabic. |
| 4 | Admin ka likha mawaad (hidayat, headline, warnings, levels, diploma / technology naam) — asal column Urdu; `i18n` JSON column mein English / Arabic (catalog mein Urdu bhi). Admin mein har field ke 3 khaane + **Auto-translate** (mojooda AI key). Khali tarjuma → built-in default (seeded texts) ya asal text. | Teeno zabanon mein sahi mawaad, admin par bojh kam. |
| 5 | Naam **English huroof** mein (CNIC / passport jaisa) zaroori + Urdu / Arabic rasm-ul-khat mein naam **ikhtiyari**. English certificate par English naam; Urdu / Arabic certificate par ikhtiyari naam (na ho to English). | International certificate ka qaida; ek certificate teen zabanon mein sahi dikhe. |
| 6 | Test ki zaban har student ki (`AiTestStudent.testLanguage`), registration par zaroori, test se pehle dashboard se badal sakta hai; attempt par snapshot `language`. Arabic sawal (MSA). Settings ki global "question language" hata di (column reh gaya). | Owner: test usi zaban mein jo student chune. |
| 7 | **Certificate**: table `AiTestCertificate` (number `KQ-XXXX-XXXX-XXXX`, 60-bit random, Crockford base32), admin ke **Pass** par khud jari (attempt se juda, attempt purge ho jaye tab bhi baqi); Pass → Fail par revoke, dobara Pass par wapas valid. Snapshot: naam, waldiyat, diploma, technology, level (teeno zabanon ke naam), tareekh. Admin: list / search / revoke / restore / "details refresh" (wahi number). | Ek certificate, ek number, teen zabanen. |
| 8 | **PDF**: browser mein canvas par certificate (A4 landscape, 300 dpi) — Urdu Nastaliq / Arabic shaping browser khud sahi karta hai — phir apna chhota PDF writer (JPEG page + clickable verify link + metadata). Ek zaban = ek PDF; "teeno ek file mein" = 3 pages. QR code `qrcode` npm package se. | Server par Urdu / Arabic shaping (fontkit / pdf-lib) bharosemand nahi; koi bhari dependency nahi. |
| 9 | **Verify**: `/verify` (number likhein) + `/verify/KQ-...` (valid / revoked / nahi mila + tafseel + certificate ki tasveer), zaban switcher. Email / payment kuch nahi dikhta. | Employer / idara khud tasdeeq kare. |
| 10 | Naya design: brand header (logo + wordmark), hero, "kaise kaam karta hai" 4 qadam, hidayat, verify banner, footer; register 3 hisson mein; dashboard par progress timeline; test runner exam jaisa; logical CSS (start / end) taa ke RTL / LTR dono theek. | "Local / beginner" look khatam. |
| 11 | Student ko "AI" kahin nahi: titles, hidayat, paighamat, prompt ke jawab. Admin mein module ka naam Kabiliq Test; AI wale admin features (AI check, AI hidayat) ka label admin ke liye theek. | Owner ki shart. |
| 12 | Indexing: test domain par sirf home `/` aur `/verify` index ho sakte hain; baqi (dashboard, test, register, login, verify result) `noindex`. | Brand discoverable, zaati data index na ho. |

## 2. Phases + checklist

- [x] A. Schema + migration `20261220120000_kabiliq_upgrade` (i18n columns, student native names +
      testLanguage, attempt language, certificate table, hidayat / levels / catalog / headline ke
      tarjume sirf jab text default ho; nayi hidayat 10 certificate ke baare mein).
- [x] B. i18n core (dictionaries ur / en / ar, server + client helpers, localized admin content).
- [x] C. Naam + raaste: `/kabiliq` alias, `/admin/kabiliq`, nav labels, metadata.
- [x] D. Portal redesign (layout, home, register, login, dashboard, test runner, level / language
      picker) — sab texts dictionary se.
- [x] E. API errors teeno zabanon mein; register (English naam + native + testLanguage); me/level →
      level + testLanguage; attempt start → student ki zaban.
- [x] F. Certificates: lib, issue / revoke on decide, student data, verify pages, canvas renderer +
      PDF writer + QR, dashboard card, admin Certificates tab, attempt detail par number.
- [x] G. Admin: tarjuma fields (hidayat, settings texts, levels, catalog) + Auto-translate API.
- [x] H. Tests: `npm run test:ai-test` (i18n keys barabar, code format / normalize, PDF writer,
      middleware alias), e2e (naye raaste, register, Arabic test, pass → certificate → verify →
      revoke), tsc, lint, build, browser screenshots (ur / en / ar).
- [x] I. Live: `prisma migrate deploy` (sirf naya migration) → push (2d6e302) → live check — 2026-12-20.

## 3. Badli hui cheezen (owner ke liye list)

**Naam aur raaste**
- Student ko har jagah "Kabiliq Test" (Urdu: "Kabiliq ٹیسٹ", Arabic: "اختبار Kabiliq"); "AI Test" /
  "مصنوعی ذہانت" kahin nahi (titles, hidayat, paighamat, errors). Admin menu + page: "Kabiliq Test".
- Main domain par portal `/kabiliq` (purana `/ai-test` link khud `/kabiliq` par); admin
  `/admin/kabiliq` (purana `/admin/ai-test` khud wahan). Test domain (kabiliq.com) par raaste wahi:
  `/`, `/register`, `/login`, `/dashboard`, `/test`, naya `/verify`.
- Andar ke naam (database tables, `/api/ai-test`, cookie) nahi badle — purana data / login mehfooz.

**Teen zabanen**
- Portal pehle Urdu mein; header / footer se English ya Arabic (pasand cookie mein yaad). Urdu /
  Arabic daayen se baayen, English baayen se daayen. Sab buttons, paighamat, errors teeno zabanon mein.
- Registration par **test ki zaban** (Urdu / English / Arabic) zaroori — AI sawal usi zaban mein
  banata hai (Arabic = fasih Arabic). Student test se pehle / fail ke baad dashboard se zaban aur
  level badal sakta hai. Examiner ke "expected answer" hamesha English mein (admin parh sake).
- Settings ki purani "Sawalon ki zuban" (sab ke liye ek) hata di — ab har student ki apni.
- Admin ka likha mawaad (hidayat, home headline, warnings, disclaimer, bank note, levels ke naam /
  wazahat, diploma / technology ke naam) ke English / Arabic khaane + **"AI se tarjuma"** button
  (sirf mashwara, admin dekh kar Save kare). Khali chhorein to built-in tarjuma / asal text.

**Naam (certificate ke liye)**
- Naam aur walid ka naam ab **English huroof** mein zaroori (CNIC / passport jaisa); Urdu / Arabic
  mein naam ikhtiyari (Urdu / Arabic certificate par wahi). Admin Students edit mein bhi yahi qaida.

**Certificate + verify**
- Admin Review mein **Pass** → certificate khud jari (number misal `KQ-7F3K-9M2P-4XQA`). Fail karne
  par certificate "Revoked"; dobara Pass par wahi number wapas valid.
- Student dashboard: certificate ki tasveer + Urdu / English / Arabic PDF (alag alag) ya teeno ek
  file (3 page) — certificate aur number ek hi. PDF A4 landscape, 300 dpi, QR code + click-able
  verify link.
- Verify page (`/verify`, `/verify/KQ-...`) teeno zabanon mein: valid / revoked / nahi mila +
  naam, waldiyat, technology, diploma, level, tareekh (email / payment kabhi nahi). Revoke ki wajah
  public nahi.
- Admin naya tab **Certificates**: talash (number / naam / email), Valid / Revoked, Dekhein / PDF,
  Verify page, Revoke (wajah ke saath), Wapas valid, "Details refresh" (naam theek kiya ho to wahi
  number naye naam ke saath), aur jo Pass test certificate ke baghair reh gaye unhein jari karna.
- Student delete ya purane test purge karne par bhi certificate record rehta hai (verify hota rahe).

**Design**
- Naya brand (logo + wordmark), navy / teal / gold rang, hero, "Tareeqa-e-kaar" 4 qadam, hidayat,
  verify banner, footer; register 3 hisson mein (stepper); dashboard par progress timeline; test
  page exam jaisa.
- Test shuru karne se pehle **candidate declaration** checkbox (khud test dunga, koi madad nahi).
- "Click to Test" button ka naam wahi rakha (owner ka diya hua).

**Database (live migration `20261220120000_kabiliq_upgrade`)**
- Nayi columns / table sirf (purana data mehfooz). Data tabdeeli sirf jahan text default tha:
  - Hidayat 1 ("یہ ٹیسٹ ... مصنوعی ذہانت (AI) ...") → Kabiliq wala jumla (agar mojood ho).
  - Hidayat 2 → naam English huroof mein + test ki zaban ka zikr.
  - Nayi hidayat (aakhir mein): certificate, PDF aur verify ke baare mein.
  - Hidayat 1–9 + nayi ke English / Arabic tarjume.
  - Home headline "Prove Your Skills. Earn Your Worth." → Urdu asal "اپنی مہارت ثابت کریں، اپنی اصل
    قدر پائیں۔" + English (aap ka jumla) + Arabic tarjuma.
  - "Diploma of Associate Engineer" / "Civil Technology" ke Urdu / Arabic naam.

**Doosri tabdeeliyan**
- Student ko server ke andar ka error kabhi nahi (sirf saaf paigham us ki zaban mein).
- Indexing: test domain par sirf home aur `/verify` Google mein aa sakte hain; baqi `noindex`.
- Nayi dependency: `qrcode` (QR code banane ke liye).
- Settings hint: "AI ke liye mazeed hidayat" mein koi khaas level (maslan beginner) na likhein.
