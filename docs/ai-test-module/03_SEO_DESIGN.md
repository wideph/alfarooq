# Kabiliq Test — SEO + design (2026-12-21)

Owner: "is ke SEO ki tamam tarteeb karo", "design — khas tor par Urdu — aisa ho ke har banda kahe
wao, jaise kisi international idare ki website", aur "international standard ke liye mujhe kya karna
chahiye" (jawab: §4). Pehle ke faisle: `02_KABILIQ_UPGRADE.md`.

## 1. SEO

| Cheez | Kaise | File |
|-------|-------|------|
| Har zaban ka apna address | Urdu `/`, English `/en`, Arabic `/ar` (+ wahi page: `/en/verify`…). Main domain par `/kabiliq/en/...`. `/ur/...` → 308 bina prefix. Cookie `kq_lang` en / ar + bina prefix → 307 us zaban par (crawler ke paas cookie nahi → Urdu). Prefix wale page par cookie khud set (API ke paighamat usi zaban mein). | `src/middleware.ts` (`portalPage`), `src/lib/ai-test/locale-path.ts` |
| Zaban kahan se | Pages: header `x-kq-lang` (URL); API: cookie. Links: `getPortalBase()` / `usePortalHref()` zaban ka prefix khud lagate hain. Switcher asal `<a href>` (poora page naye address par); test ke dauran chhupa. | `i18n-server.ts`, `portal-server.ts`, `portal/PortalProvider.tsx`, `portal/LanguageSwitcher.tsx` |
| Canonical + hreflang | Index hone wale pages (home, `/verify`, `/privacy`) par canonical aur `ur` / `en` / `ar` / `x-default` (= Urdu). Origin = request ka host (kabiliq.com → Vercel www par bhejta hai, is liye canonical www). | `src/lib/ai-test/seo.ts` (`portalMetadata`) |
| Index kya hota hai | Sirf test domain par: home, verify form, privacy (teeno zabanen). Baqi (login, register, dashboard, test, verify natije) `noindex` (header + meta). Main domain ka `/kabiliq` hamesha noindex. | middleware `isIndexablePortalPath`, `seo.ts` |
| robots.txt / sitemap.xml | Test domain ki apni (pehle main website ki aati thi). Sitemap: 3 pages × 3 zabanen + hreflang. | `src/app/ai-test/robots.txt/route.ts`, `sitemap.xml/route.ts`, middleware `PORTAL_ROOT_FILES` |
| Title / description | Har zaban ka alag (`t.seo.*`); title ≤ 65, description ≤ 200 huroof (test mein check). | `i18n/{en,ur,ar}.ts` |
| Share card | Open Graph + Twitter `summary_large_image`; tasveer `/og-image.png` (1200×630, `next/og`, sirf Latin huroof). | `src/app/ai-test/og-image.png/route.tsx` |
| Structured data | Home par JSON-LD: `Organization`, `WebSite`, `FAQPage`. | `src/app/ai-test/page.tsx` |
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

## 3a. 2026-12-21 (shaam): shanakht, sawalon ka mayaar, certificate, search engines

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

## 5. 2026-12-22: naya nishan, naqsh, certificate v3, mobile, technical + medical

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
