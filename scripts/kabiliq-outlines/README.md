# Kabiliq — course outlines (har technology ke 5 level ke topics)

Website par har shobe ka course outline (`/outline/<key>`, misal `/ur/outline/civil-technology`) aur **har test isi
outline se** banta hai: level L ka paper level 1…L ke tamam topics se (level L ke apne naye topics ~55%, pichle levels
~45%), har sawal ek random chune hue topic par (`src/lib/ai-test/outlines.ts` `createTopicDealer`).

- Data: `src/lib/ai-test/outlines.json` (repo mein, ~1.3 MB, sirf server — browser ke bundle mein nahi).
  Key = technology ke English naam ka slug (`src/lib/ai-test/outline-key.ts`; qausain hat-te hain, "&" → "and").
  Ek naam kai programs mein ho (misal "Electrician") to ek hi outline.
- Har entry: `name {en, ur, ar}`, `field`, `levels[5]` — har level ke **sirf naye** topics (5–9), teeno zabanon mein,
  barabar ginti. Level 2 ke page par "level 1 ke tamam topics bhi shamil", level 3 par "level 1 ta 2"… (UI khud likhta hai).
- Jaanch (`src/lib/ai-test/outline-shape.ts` `validateOutline`): 5 level, ginti barabar, koi topic dohraya nahi (kisi
  neeche wale level ka bhi nahi), lambai ≤ 90, Urdu / Arabic apne rasm-ul-khat mein, English mein Urdu / Arabic nahi.

## Likhwana (project ki apni AI se)

Key live `SiteSettings` (Admin → Settings → AI bot) se **sirf parhi** jati hai, kabhi print nahi hoti. Database mein kuch
nahi likha jata — sirf `outlines.json`.

```bash
./node_modules/.bin/tsx --env-file=.env scripts/kabiliq-outlines/generate.ts --limit 3          # aazmaish (pehle 3)
./node_modules/.bin/tsx --env-file=.env scripts/kabiliq-outlines/generate.ts                    # jo baqi hain (dobara chalayein to wahin se)
./node_modules/.bin/tsx --env-file=.env scripts/kabiliq-outlines/generate.ts --only civil-technology --force   # ek dobara
./node_modules/.bin/tsx scripts/kabiliq-outlines/check.ts                                       # catalog ke har course ka outline + durust?
```

- Courses `scripts/kabiliq-catalog/data.ts` (BBTE + BMFQ, 324 technologies → 285 alag courses) se.
- Har course ek AI call (~5k tokens), 3 dafa tak dobara; har jawab ke baad file mehfooz (atomic). `--concurrency 6`.
- 2026-12-22: DeepSeek (`deepseek-v4-pro`) se 285 / 285, sab durust (35–40 topics har course).

## Naya shoba (admin ne khud add kiya)

Outline us ke English naam (`i18n.en.name`, warna asal naam) ki key se milta hai. Na mile to: shoba chalta rahega, test
purane tareeqe (syllabus ke hisse) se banega aur outline page nahi hoga. Outline chahiye to us shobe ko
`scripts/kabiliq-catalog/data.ts` mein daal kar `generate.ts --only <key>` chalayein aur commit karein.
