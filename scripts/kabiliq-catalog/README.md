# Kabiliq Test — catalog (programs + technologies / trades)

Owner (2026-12-20): "bbte.edu.pk ke courses mein se tamam categories aur un ki technologies add karo, aur isi
tarah bmfq.edu.pk se bhi tamam medical trade add karo."

| File | Kya hai |
|------|---------|
| `data.ts` | Poora catalog: **13 programs, 324 technologies** — teeno zabanon ke naam, zeli group, AI ke topics. Sirf data. |
| `seed.ts` | `data.ts` ko database mein dalta hai. Bar bar chalaya ja sakta hai (jo pehle se hai woh nahi chherta). |

## Kahan se

| Board | Page | Kya liya |
|-------|------|----------|
| Balochistan Board of Technical Education (BBTE) | <https://bbte.edu.pk/courses> | 11 categories aur un ke disciplines (283). DAE, Advance Diploma aur Professional Diploma ki zeli taqseem ("Civil and Construction" …) `group` mein. |
| Balochistan Medical Faculty Quetta (BMFQ) | <https://bmfq.edu.pk/programs> | Two Years (27) + One Year (14) = 41 medical trades; har ek ke "Skills Taught" → `aiTopics` (AI isi nisab par sawal banata hai). |

BMFQ ke dono programs ka shoba **Medical** hai (certificate par "ye license nahi" wali line); BBTE ke tamam programs
**Technical** — un ke sehat se mutaliq disciplines (misal DAE → "Critical Health Care Technology") bhi. Kisi program
ka shoba badalna ho: Admin → Kabiliq Test → Diploma / Technology → "Naam / shoba".

## Naam: board ke likhe hue, sirf saaf ghaltiyan theek

| Board ki website par | Catalog mein | Wajah |
|----------------------|--------------|-------|
| `Matric Vocation` | `Matric Vocational` | Board ke apne matn mein "Matric Vocational" |
| `ARCHITECTURE TECHNOLOGY`, `DIES & MOULD`, BMFQ ke poore bare huroof wale naam | `Architecture Technology`, `Dies & Mould`, `Cardiac Technician` … | Bare / chhote huroof |
| `Chemical and PetrochemicalChemical Technology` | `Chemical Technology` | Group ka naam technology ke naam se jur gaya tha |
| `Business Developmal Marketing` (Diploma in Commerce) | `Business Development and Marketing` | Likhai ki ghalti |
| `… 6 Month Duration` / `… 1 Year Duration` (HSE) | `… (6 Months)` / `… (1 Year)` | Saaf andaaz |
| `Welding TIG/MIG` | `Welding (TIG/MIG)` | Saaf andaaz |
| `Furniture Design & Technology` (DAE mein do dafa) | ek dafa ("Other Specialized Programs") | Dohraya hua |
| `Diploma in Information Technology (DIT)` — koi discipline nahi | ek technology: `Information Technology` | Technology ke baghair program student ko nazar nahi aata |
| Shuru / aakhir ki faaltu space | hata di | — |

Urdu naam = Pakistan mein raaij andaaz (English lafz Urdu rasm-ul-khat mein); Arabic naam = tarjuma. Admin har naam
badal sakta hai (Diploma / Technology tab → pencil).

## Chalana

```bash
# 1) dekhna ke kya hoga (kuch nahi likhta)
npx tsx --env-file=.env scripts/kabiliq-catalog/seed.ts
# 2) likhna
npx tsx --env-file=.env scripts/kabiliq-catalog/seed.ts --apply
```

- Program / technology naam se milayi jati hai (bare-chhote huroof aur nishanon ka farq nahi). Jo pehle se hai us ka
  naam, tarjuma aur chalu / band **nahi** badalta; sirf khali tarjuma, zeli group, khali `aiTopics` aur tarteeb poori hoti hai.
  (Ek istisna: "Civil Technology" ka purana Arabic tarjuma — agar ab bhi wahi ho — baqi fehrist jaisa kar diya jata hai.)
- Kuch delete nahi hota. Jo cheez admin ne khud banayi ho aur `data.ts` mein na ho, waise hi rehti hai.
- Test: `npm run test:ai-test` (ginti, teeno zabanon ke naam, dohraye hue naam, group, AI topics).
