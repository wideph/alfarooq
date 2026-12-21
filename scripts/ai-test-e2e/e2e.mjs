// Kabiliq Test module (andar ka naam ai-test) — end-to-end API test (local DB + asal AI key).
const PORT = process.env.E2E_PORT || "3917";
const BASE = `http://localhost:${PORT}`;
const DOMAIN_BASE = `http://127.0.0.1:${PORT}`;
let passed = 0, failed = 0;
const ok = (name, cond, detail) => { if (cond) { passed++; console.log("  ✅", name); } else { failed++; console.log("  ❌", name, detail ?? ""); } };

function jar() {
  const cookies = {};
  return {
    header: () => Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; "),
    set(key, value) { cookies[key] = value; },
    take(res) { for (const c of res.headers.getSetCookie?.() || []) { const [pair] = c.split(";"); const i = pair.indexOf("="); cookies[pair.slice(0, i)] = pair.slice(i + 1); } },
  };
}
async function call(j, method, url, body, opts = {}) {
  const headers = { cookie: j.header(), ...(opts.headers || {}) };
  let payload = body;
  if (body !== undefined && !(body instanceof FormData) && !(body instanceof Uint8Array)) { headers["content-type"] = "application/json"; payload = JSON.stringify(body); }
  const res = await fetch((opts.base || BASE) + url, { method, headers, body: payload, redirect: "manual" });
  j.take(res);
  const type = res.headers.get("content-type") || "";
  const data = type.includes("json") ? await res.json() : opts.raw ? new Uint8Array(await res.arrayBuffer()) : await res.text();
  return { status: res.status, data, res };
}

const admin = jar(), student = jar();
const ARABIC_SCRIPT = /[\u0600-\u06FF]/;
const withLang = (lang) => { const j = jar(); j.set("kq_lang", lang); return j; };
// Vercel har request par visitor ka mulk bhejta hai — local par yahi header khud lagate hain.
const from = (country, extra = {}) => ({ ...extra, headers: { "x-vercel-ip-country": country } });
const where = (res) => { const l = res.headers.get("location"); return l ? new URL(l, BASE).pathname + new URL(l, BASE).search : ""; };
const t0 = Date.now();

console.log("\n▶ Admin setup");
let r = await call(admin, "POST", "/api/auth/login", { email: "e2e-admin@local.test", password: "e2e-pass-123" });
ok("admin login", r.status === 200, r.data);
r = await call(admin, "PUT", "/api/admin/ai-test/settings", {
  testDomain: "127.0.0.1", feeAmount: 1000, bankName: "Meezan Bank", accountTitle: "Alfarooq Services", accountNumber: "0123-4567890",
  iban: "PK00MEZN0001234567890", resetEmail: "wideph6@mail.com", waitHours: 48, attemptsPerFee: 2,
  portalTitle: "اپنی مہارت ثابت کریں (e2e)", i18n: { en: { portalTitle: "Prove Your Skills (e2e)" }, ar: { portalTitle: "" } },
});
ok("settings save (domain 127.0.0.1 + headline teen zabanen)", r.status === 200 && r.data.settings.testDomain === "127.0.0.1" && r.data.settings.i18n?.en?.portalTitle === "Prove Your Skills (e2e)", r.data);
r = await call(admin, "GET", "/api/admin/ai-test/settings");
ok("settings GET: teeno zabanon ke defaults", Boolean(r.data.defaults?.paymentWarning?.ar && r.data.defaults?.portalTitle?.en), r.data.defaults);
r = await call(admin, "POST", "/api/admin/ai-test/diplomas", { name: "DAE", i18n: { ur: { name: "ڈی اے ای" }, ar: { name: "دبلوم DAE" } } });
const diplomaId = r.data.diploma?.id; ok("diploma add", Boolean(diplomaId), r.data);
r = await call(admin, "POST", "/api/admin/ai-test/technologies", { diplomaTypeId: diplomaId, name: "Computer Information Technology", aiTopics: "MS Office, computer basics, internet, HTML" });
const techId = r.data.technology?.id; ok("technology add", Boolean(techId), r.data);
r = await call(admin, "PATCH", `/api/admin/ai-test/technologies/${techId}`, { i18n: { ur: { name: "کمپیوٹر انفارمیشن ٹیکنالوجی" }, ar: { name: "تقنية معلومات الحاسوب" } } });
ok("technology ke naam ur / ar", r.status === 200, r.data);
r = await call(admin, "POST", "/api/admin/ai-test/diplomas", { name: "Nursing (e2e)", field: "medical", i18n: { ur: { name: "نرسنگ (e2e)" } } });
const medicalId = r.data.diploma?.id;
ok("medical diploma add (shoba i18n ke andar)", r.status === 200 && r.data.diploma?.i18n?.field === "medical" && r.data.diploma?.i18n?.ur?.name === "نرسنگ (e2e)", r.data);
r = await call(admin, "POST", "/api/admin/ai-test/technologies", { diplomaTypeId: medicalId, name: "Nursing Assistant" });
ok("medical diploma ki technology", r.status === 200, r.data);
const medicalTechId = r.data.technology?.id;
r = await call(admin, "PATCH", `/api/admin/ai-test/diplomas/${medicalId}`, { i18n: { en: { name: "Nursing (e2e, en)" } } });
ok("naam ka tarjuma badla → shoba medical hi", r.data.diploma?.i18n?.field === "medical" && r.data.diploma?.i18n?.en?.name === "Nursing (e2e, en)" && r.data.diploma?.i18n?.ur?.name === "نرسنگ (e2e)", r.data);
r = await call(admin, "PATCH", `/api/admin/ai-test/diplomas/${medicalId}`, { field: "x" });
ok("ghalat shoba → 400", r.status === 400, r.data);
r = await call(admin, "POST", "/api/admin/ai-test/codes", { code: "FULL100", kind: "percent", value: 100, maxUses: 1 });
ok("code FULL100 (1 entry)", r.status === 200, r.data);
r = await call(admin, "POST", "/api/admin/ai-test/codes", { code: "HALF", kind: "percent", value: 50, maxUses: 5 });
ok("code HALF 50%", r.status === 200, r.data);
r = await call(admin, "POST", "/api/admin/ai-test/instructions", { text: "نئی ہدایت (ٹیسٹ)", i18n: { en: { text: "New guideline (e2e)" }, ar: { text: "إرشاد جديد (e2e)" } } });
ok("hidayat add (ur + en + ar)", r.status === 200 && r.data.instruction?.i18n?.en?.text === "New guideline (e2e)", r.data);
r = await call(admin, "GET", "/api/admin/ai-test/instructions");
const ids = r.data.instructions.map((i) => i.id);
r = await call(admin, "PUT", "/api/admin/ai-test/instructions", { ids: [ids[ids.length - 1], ...ids.slice(0, -1)] });
r = await call(admin, "GET", "/api/admin/ai-test/instructions");
ok("hidayat tarteeb (aakhri → pehli)", r.data.instructions[0].text === "نئی ہدایت (ٹیسٹ)", r.data.instructions[0]);

console.log("\n▶ Levels (admin)");
r = await call(admin, "GET", "/api/admin/ai-test/levels");
const totals = (r.data.levels || []).map((l) => l.shortCount + l.mcqCount);
ok(`5 level seed, har agle mein zyada sawal (${totals.join("/")})`, r.data.levels?.length === 5 && totals.every((t, i) => i === 0 || t > totals[i - 1]), r.data);
const L2_DIFF = "Easy. First-year DAE basics only (e2e).";
r = await call(admin, "PATCH", "/api/admin/ai-test/levels/2", { name: "لیول 2 — آسان", difficulty: L2_DIFF, shortCount: 2, mcqCount: 4 });
ok("level 2 save (2 zabani + 4 MCQ)", r.status === 200 && r.data.level.shortCount === 2 && r.data.level.mcqCount === 4, r.data);
r = await call(admin, "PATCH", "/api/admin/ai-test/levels/3", { isActive: false });
ok("level 3 band (sirf toggle — naam wahi, wazahati line nahi)", r.status === 200 && r.data.level.isActive === false && r.data.level.name === "لیول 3 — درمیانہ" && !("studentNote" in r.data.level), r.data);
r = await call(admin, "PATCH", "/api/admin/ai-test/levels/9", { isActive: false });
ok("level 9 → 404", r.status === 404);

console.log("\n▶ Portal pages + domain + zabanen");
r = await call(jar(), "GET", "/ai-test/register?x=1");
ok("purana /ai-test/register → /kabiliq/register (308)", r.status === 308 && (r.res.headers.get("location") || "").endsWith("/kabiliq/register?x=1"), r.res.headers.get("location"));
r = await call(jar(), "GET", "/kabiliq?x=1");
ok("/kabiliq (mulk maloom nahi) → /kabiliq/ur (307, cache nahi)", r.status === 307 && where(r.res) === "/kabiliq/ur?x=1" && (r.res.headers.get("cache-control") || "").includes("no-store"), where(r.res));
r = await call(jar(), "GET", "/kabiliq", undefined, from("PK"));
ok("Pakistan → Urdu", r.status === 307 && where(r.res) === "/kabiliq/ur", where(r.res));
r = await call(jar(), "GET", "/kabiliq/register", undefined, from("SA"));
ok("Saudi Arabia → Arabic (/kabiliq/ar/register)", r.status === 307 && where(r.res) === "/kabiliq/ar/register", where(r.res));
r = await call(jar(), "GET", "/kabiliq", undefined, from("US"));
ok("baqi dunya (USA) → English", r.status === 307 && where(r.res) === "/kabiliq/en", where(r.res));
r = await call(withLang("en"), "GET", "/kabiliq/login?next=1", undefined, from("PK"));
ok("khud chuni zaban (cookie en) mulk par ghalib → /kabiliq/en/login", r.status === 307 && where(r.res) === "/kabiliq/en/login?next=1", where(r.res));
r = await call(jar(), "GET", "/kabiliq/ur");
ok(
  "main /kabiliq/ur 200 + Urdu (rtl) + headline + links /kabiliq/ur/...",
  r.status === 200 && r.data.includes('dir="rtl"') && r.data.includes("اپنی مہارت ثابت کریں (e2e)") && r.data.includes('href="/kabiliq/ur/guidelines"') && r.data.includes('href="/kabiliq/ur/register"') && r.data.includes('href="/kabiliq/ur/verify"'),
  r.status
);
ok("portal par 'AI Test' / 'AI ٹیسٹ' nahi", !/\bAI[\s-]*(Test|ٹیسٹ)/.test(r.data));
ok("home par levels hain magar un ki wazahati line nahi", r.data.includes('id="levels"') && !r.data.includes("شارٹ کورس") && !r.data.includes("ڈپلومہ کا پہلا سال"));
ok("home par ab hidayat ki fehrist nahi (alag page par)", !r.data.includes("نئی ہدایت"));
r = await call(jar(), "GET", "/kabiliq/ur/guidelines");
ok("hidayat ka alag page: admin ki hidayat + shanakhti card + register ka link", r.status === 200 && r.data.includes("نئی ہدایت") && r.data.includes("شناختی کارڈ") && r.data.includes('href="/kabiliq/ur/register"'), r.status);
r = await call(jar(), "GET", "/kabiliq/en");
ok("English (/kabiliq/en): ltr + headline + links /kabiliq/en/...", r.status === 200 && r.data.includes('dir="ltr"') && r.data.includes("Prove Your Skills (e2e)") && r.data.includes('href="/kabiliq/en/register"'), r.status);
ok("zaban wala page cookie khud set nahi karta (sirf visitor ke chunne par)", !(r.res.headers.get("set-cookie") || "").includes("kq_lang"));
r = await call(jar(), "GET", "/kabiliq/en/guidelines");
ok("/kabiliq/en/guidelines: hidayat ka English tarjuma", r.data.includes("New guideline (e2e)") && r.data.includes("ID card"), r.status);
r = await call(jar(), "GET", "/kabiliq/ar");
ok("Arabic (/kabiliq/ar): rtl + lang=ar + default headline", r.data.includes('lang="ar"') && r.data.includes('dir="rtl"') && !r.data.includes("Prove Your Skills (e2e)"), r.status);
r = await call(jar(), "GET", "/kabiliq/ar/guidelines");
ok("/kabiliq/ar/guidelines: hidayat ka Arabic tarjuma", r.data.includes("إرشاد جديد (e2e)"), r.status);
r = await call(withLang("en"), "GET", "/kabiliq/ur/login");
ok("/kabiliq/ur/login (cookie en) → Urdu hi, redirect nahi", r.status === 200 && r.data.includes('lang="ur"'), r.status);

console.log("\n▶ SEO (test domain)");
r = await call(jar(), "GET", "/", undefined, { base: DOMAIN_BASE });
ok("test domain / (mulk maloom nahi) → /ur (307)", r.status === 307 && where(r.res) === "/ur", where(r.res));
r = await call(jar(), "GET", "/", undefined, from("AE", { base: DOMAIN_BASE }));
ok("test domain / + UAE → /ar", where(r.res) === "/ar", where(r.res));
r = await call(jar(), "GET", "/", undefined, from("GB", { base: DOMAIN_BASE }));
ok("test domain / + UK → /en", where(r.res) === "/en", where(r.res));
r = await call(jar(), "GET", "/ur", undefined, { base: DOMAIN_BASE });
const head = r.data;
ok(
  "home: canonical /ur + hreflang ur / en / ar + x-default (bina zaban ka address)",
  /<link rel="canonical" href="http:\/\/127\.0\.0\.1:\d+\/ur"/.test(head) && ["ur", "en", "ar", "x-default"].every((l) => head.includes(`hrefLang="${l}"`)) && /hrefLang="x-default" href="http:\/\/127\.0\.0\.1:\d+\/?"/.test(head),
  head.match(/<link rel="(canonical|alternate)"[^>]*>/g)
);
ok("home: index + Open Graph + Twitter card + share image", head.includes('<meta name="robots" content="index, follow"') && head.includes('property="og:image"') && head.includes("/og-image.png") && head.includes('name="twitter:card" content="summary_large_image"'));
ok("home: JSON-LD (Organization + logo + rabta, WebSite)", ["Organization", "WebSite", "ContactPoint"].every((type) => head.includes(`"@type":"${type}"`)) && /"logo":"http:\/\/127\.0\.0\.1:\d+\/icon\/512"/.test(head) && head.includes('"email":"wideph6@mail.com"'));
ok("home: favicon (SVG + 48 / 96 / 192 PNG)", head.includes('href="/kabiliq-icon.svg"') && ["/icon/48", "/icon/96", "/icon/192"].every((icon) => head.includes(`href="${icon}"`)));
ok(
  "home: hisse + naye pages ke links",
  ["how", "certificate", "programs", "levels", "why", "faq"].every((id) => head.includes(`id="${id}"`)) && ["/ur/programs", "/ur/certificate", "/ur/faq", "/ur/guidelines", "/ur/privacy", "/ur/verify"].every((href) => head.includes(`href="${href}"`))
);
ok("home: naya hero — talash ka khana, ginti ki patti, guilloche", head.includes('role="combobox"') && head.includes("kq-gold-text") && /href="\/kabiliq-guilloche\.svg\?v=[a-z0-9]+#kq-rosette"/.test(head) && head.includes("kq-seal-edge"));
r = await call(jar(), "GET", "/kabiliq-guilloche.svg", undefined, { base: DOMAIN_BASE });
ok("bareek naqsh ki file: SVG, saal bhar ka cache, dono phool", r.status === 200 && (r.res.headers.get("content-type") || "").includes("image/svg+xml") && (r.res.headers.get("cache-control") || "").includes("immutable") && r.data.includes('id="kq-rosette-sm"'), r.status);
ok("home: dilkash title (Urdu)", /<title>Kabiliq — آن لائن اسکل ٹیسٹ دیں، تصدیق شدہ سرٹیفکیٹ حاصل کریں<\/title>/.test(head), head.match(/<title>[^<]*<\/title>/)?.[0]);
r = await call(jar(), "GET", "/en", undefined, from("PK", { base: DOMAIN_BASE }));
ok("/en (Pakistan se bhi): English home, canonical /en, index, redirect nahi", r.status === 200 && /<link rel="canonical" href="[^"]*\/en"/.test(r.data) && r.data.includes("Frequently asked questions") && !r.res.headers.get("x-robots-tag"), r.status);
ok("/en: title English", /<title>Kabiliq — Prove Your Skills Online, Earn a Verified Certificate<\/title>/.test(r.data), r.data.match(/<title>[^<]*<\/title>/)?.[0]);
r = await call(jar(), "GET", "/en/faq", undefined, { base: DOMAIN_BASE });
ok(
  "/en/faq: tamam 12 sawal (outline + doosra shoba bhi) + FAQPage + BreadcrumbList + index",
  r.status === 200 && (r.data.match(/"@type":"Question"/g) || []).length === 12 && r.data.includes("What does the test cover?") && r.data.includes('"@type":"BreadcrumbList"') && r.data.includes("medical certificate a licence") && !r.res.headers.get("x-robots-tag"),
  r.status
);
r = await call(jar(), "GET", "/ur/programs", undefined, { base: DOMAIN_BASE });
ok(
  "/ur/programs: technical + medical programs (khulne wali fehrist), levels, medical ki wazahat, index",
  r.status === 200 && r.data.includes("ڈی اے ای") && r.data.includes("نرسنگ (e2e)") && r.data.includes(`id="p-${diplomaId}"`) && r.data.includes(`id="p-${medicalId}"`) && r.data.includes("میڈیکل سرٹیفکیٹ لائسنس نہیں") && r.data.includes('id="levels"') && !r.res.headers.get("x-robots-tag"),
  r.status
);
ok(
  "/ur/programs: har technology ka naam HTML mein; outline wali → us ka course outline, baqi → registration (?trade=)",
  r.data.includes("کمپیوٹر انفارمیشن ٹیکنالوجی") && r.data.includes('href="/ur/outline/computer-information-technology"') && r.data.includes(`href="/ur/guidelines?trade=${medicalTechId}"`),
  r.status
);
// "Apna shoba talash karein": fehrist ka API (zaban address mein) + chuna hua shoba hidayat → register tak.
r = await call(jar(), "GET", "/api/ai-test/catalog?lang=ur");
ok(
  "catalog API (ur): programs + technologies [id, naam, English, program], CDN cache",
  r.status === 200 && r.data.programs?.some((item) => item.id === medicalId && item.medical === true && item.name === "نرسنگ (e2e)") && r.data.trades?.some((item) => item[0] === techId && item[1] === "کمپیوٹر انفارمیشن ٹیکنالوجی" && item[2] === "Computer Information Technology") && (r.res.headers.get("cache-control") || "").includes("s-maxage"),
  r.data
);
r = await call(jar(), "GET", "/api/ai-test/catalog?lang=en");
ok("catalog API (en): English naam, dohraya hua English khali", r.data.trades?.some((item) => item[0] === techId && item[1] === "Computer Information Technology" && item[2] === ""), r.data.trades);
r = await call(jar(), "GET", `/ur/guidelines?trade=${techId}`, undefined, { base: DOMAIN_BASE });
ok(
  "/ur/guidelines?trade=…: chuna hua shoba dikhta hai aur register ke link ke saath jata hai",
  r.status === 200 && r.data.includes("کمپیوٹر انفارمیشن ٹیکنالوجی") && r.data.includes(`href="/ur/register?trade=${techId}"`) && /<link rel="canonical" href="[^"]*\/ur\/guidelines"/.test(r.data),
  r.status
);
r = await call(jar(), "GET", "/ur/guidelines?trade=nahi-hai", undefined, { base: DOMAIN_BASE });
ok("/ur/guidelines?trade=ghalat → aam page, saada register link", r.status === 200 && r.data.includes('href="/ur/register"') && !r.data.includes('href="/ur/register?trade='), r.status);
r = await call(jar(), "GET", `/ur/register?trade=${techId}`, undefined, { base: DOMAIN_BASE });
ok("/ur/register?trade=…: page khulta hai (noindex)", r.status === 200 && Boolean(r.res.headers.get("x-robots-tag")), r.status);
ok("/ur/programs: levels par wazahati line nahi", !r.data.includes("شارٹ کورس") && !r.data.includes("پہلا سال"));
r = await call(jar(), "GET", "/ar/certificate", undefined, { base: DOMAIN_BASE });
ok("/ar/certificate: Arabic, index, canonical", r.status === 200 && r.data.includes("شهادة واحدة، ثلاث لغات") && /<link rel="canonical" href="[^"]*\/ar\/certificate"/.test(r.data) && !r.res.headers.get("x-robots-tag"), r.status);
r = await call(jar(), "GET", "/robots.txt", undefined, { base: DOMAIN_BASE });
ok("robots.txt (portal ki apni) + sitemap ka pata", r.status === 200 && r.data.includes("Disallow: /api/") && /Sitemap: http:\/\/127\.0\.0\.1:\d+\/sitemap\.xml/.test(r.data) && !r.data.includes("/admin"), r.data);
r = await call(jar(), "GET", "/sitemap.xml", undefined, { base: DOMAIN_BASE });
ok(
  "sitemap.xml: (8 pages + 1 course outline) × 3 zabanen + hreflang",
  r.status === 200 && (r.data.match(/<url>/g) || []).length === 27 && r.data.includes("/en/outline/computer-information-technology</loc>") && r.data.includes("/ur/outline</loc>") && r.data.includes("/ar/verify</loc>") && r.data.includes("/ur/programs</loc>") && r.data.includes("/en/faq</loc>") && r.data.includes('hreflang="x-default"'),
  (r.data.match(/<loc>[^<]*<\/loc>/g) || []).join(" ")
);
console.log("\n▶ Course outline pages");
r = await call(jar(), "GET", "/ur/outline/computer-information-technology", undefined, { base: DOMAIN_BASE });
ok(
  "/ur/outline/…: 200, index, canonical, 5 level, 'test isi outline se', level 2 / 3 mein pichle levels shamil",
  r.status === 200 &&
    !r.res.headers.get("x-robots-tag") &&
    /<link rel="canonical" href="[^"]*\/ur\/outline\/computer-information-technology"/.test(r.data) &&
    [1, 2, 3, 4, 5].every((n) => r.data.includes(`id="level-${n}"`)) &&
    r.data.includes("آپ کا ٹیسٹ ہمیشہ اسی آؤٹ لائن سے ہو گا") &&
    r.data.includes("اس میں لیول 1 کے تمام ٹاپکس بھی شامل ہیں") &&
    r.data.includes("اس میں لیول 1 تا 4 کے تمام ٹاپکس بھی شامل ہیں"),
  r.status
);
ok("outline page: register ka link (?trade=) + LearningResource + BreadcrumbList JSON-LD", r.data.includes(`href="/ur/guidelines?trade=${techId}"`) && r.data.includes('"@type":"LearningResource"') && r.data.includes('"@type":"BreadcrumbList"'));
r = await call(jar(), "GET", "/en/outline/computer-information-technology", undefined, { base: DOMAIN_BASE });
ok("/en/outline/…: English topics + title", r.status === 200 && r.data.includes("Also includes all the topics of Level 1") && /<title>Computer Information Technology — Course Outline, Levels 1–5 · Kabiliq<\/title>/.test(r.data), r.data.match(/<title>[^<]*<\/title>/)?.[0]);
r = await call(jar(), "GET", "/en/outline/civil-technology", undefined, { base: DOMAIN_BASE });
ok("outline jis ka shoba chalu nahi → 404", r.status === 404, r.status);
r = await call(jar(), "GET", "/en/outline/NOT_A_KEY", undefined, { base: DOMAIN_BASE });
ok("ghalat outline address → 404 + noindex", r.status === 404 && Boolean(r.res.headers.get("x-robots-tag")), r.status);
r = await call(jar(), "GET", `/en/outline?trade=${techId}`, undefined, { base: DOMAIN_BASE });
ok("/en/outline?trade=… → usi shobe ka outline (redirect)", [303, 307, 308].includes(r.status) && where(r.res) === "/en/outline/computer-information-technology", `${r.status} ${where(r.res)}`);
r = await call(jar(), "GET", "/ar/outline", undefined, { base: DOMAIN_BASE });
ok("/ar/outline: tamam outlines ki fehrist, index", r.status === 200 && r.data.includes('href="/ar/outline/computer-information-technology"') && !r.res.headers.get("x-robots-tag"), r.status);
r = await call(jar(), "GET", "/ur", undefined, { base: DOMAIN_BASE });
ok("home + footer par course outlines ka link", r.data.includes('href="/ur/outline"'));

console.log("\n▶ Hifazat");
ok(
  "hifazati headers: X-Frame-Options, nosniff, Referrer-Policy, frame-ancestors, camera sirf apni site",
  r.res.headers.get("x-frame-options") === "SAMEORIGIN" &&
    r.res.headers.get("x-content-type-options") === "nosniff" &&
    Boolean(r.res.headers.get("referrer-policy")) &&
    (r.res.headers.get("content-security-policy") || "").includes("frame-ancestors 'self'") &&
    (r.res.headers.get("permissions-policy") || "").includes("camera=(self)"),
  Object.fromEntries(r.res.headers)
);
r = await call(jar(), "POST", "/api/ai-test/auth/login", { email: "x@y.z", password: "abc" }, { headers: { origin: "https://evil.example" } });
ok("doosri website se POST (CSRF) → 403", r.status === 403, r.status);
r = await call(jar(), "GET", "/api/courses?admin=true");
ok("/api/courses?admin=true kabhi CDN cache nahi", (r.res.headers.get("cache-control") || "").includes("no-store"), r.res.headers.get("cache-control"));

r = await call(jar(), "GET", "/og-image.png", undefined, { base: DOMAIN_BASE, raw: true });
ok("share image PNG (1200×630)", r.status === 200 && (r.res.headers.get("content-type") || "").includes("image/png") && r.data[1] === 0x50 && r.data.length > 20000, r.status);
r = await call(jar(), "GET", "/icon/180", undefined, { base: DOMAIN_BASE, raw: true });
ok("PNG icon 180", r.status === 200 && (r.res.headers.get("content-type") || "").includes("image/png"), r.status);
r = await call(withLang("en"), "GET", "/icon/512", undefined, from("PK", { base: DOMAIN_BASE, raw: true }));
ok("logo /icon/512: PNG, redirect nahi, 'noindex' nahi (Google mein nishan ke liye)", r.status === 200 && (r.res.headers.get("content-type") || "").includes("image/png") && !r.res.headers.get("x-robots-tag"), r.res.headers.get("x-robots-tag"));
r = await call(jar(), "GET", "/favicon.ico", undefined, { base: DOMAIN_BASE, raw: true });
ok("test domain /favicon.ico → Kabiliq ka nishan (PNG)", r.status === 200 && (r.res.headers.get("content-type") || "").includes("image/png"), r.status);
r = await call(jar(), "GET", "/manifest.webmanifest", undefined, { base: DOMAIN_BASE });
ok("web manifest", r.status === 200 && r.data.short_name === "Kabiliq" && r.data.icons?.length === 3, r.data);
r = await call(jar(), "GET", "/ar/privacy", undefined, { base: DOMAIN_BASE });
ok("/ar/privacy: 200, Arabic, index, rabte ka email, 'tracking nahi' wala jumla", r.status === 200 && r.data.includes("الخصوصية والتسجيل") && r.data.includes("mailto:wideph6@mail.com") && r.data.includes("لا تُستخدم ملفات إعلانية أو ملفات تتبّع") && !r.res.headers.get("x-robots-tag"), r.status);
r = await call(jar(), "GET", "/robots.txt");
ok("main domain robots.txt apni (portal ki nahi)", r.status === 200 && r.data.includes("/admin/"), r.data);
r = await call(jar(), "GET", "/ur", undefined, { base: DOMAIN_BASE });
ok("test domain /ur → portal (rewrite), links bina /kabiliq", r.status === 200 && r.data.includes('href="/ur/register"') && r.data.includes('href="/ur/guidelines"') && !r.res.headers.get("x-robots-tag"), r.status);
r = await call(jar(), "GET", "/kabiliq/login", undefined, { base: DOMAIN_BASE });
ok("test domain /kabiliq/login → /login (308)", r.status === 308 && new URL(r.res.headers.get("location"), DOMAIN_BASE).pathname === "/login", r.status);
r = await call(jar(), "GET", "/ur/register", undefined, { base: DOMAIN_BASE });
ok("test domain /ur/register → register form (Urdu naam technology) + noindex", r.status === 200 && r.data.includes("کمپیوٹر انفارمیشن ٹیکنالوجی") && (r.res.headers.get("x-robots-tag") || "").includes("noindex"), r.status);
ok("register par chalu level (2) hai, band level (3) nahi", r.data.includes("لیول 2 — آسان") && r.data.includes("لیول 5") && !r.data.includes("لیول 3 — درمیانہ"));
ok("register par level ki wazahati line nahi", !r.data.includes("شارٹ کورس") && !r.data.includes("B.Tech"));
r = await call(jar(), "GET", "/ur/admin", undefined, { base: DOMAIN_BASE });
ok("test domain /ur/admin → 404 (admin wahan nahi)", r.status === 404, r.status);

console.log("\n▶ Student register / login");
const reg = { name: "Ali Raza", fatherName: "Muhammad Raza", nameNative: "علی رضا", fatherNameNative: "محمد رضا", diplomaTypeId: diplomaId, technologyId: techId, testLanguage: "ar", email: "Ali.E2E@Example.com", password: "secret12", disclaimerAccepted: true };
r = await call(jar(), "POST", "/api/ai-test/auth/register", reg);
ok("level ke baghair register → 400", r.status === 400, r.data);
r = await call(jar(), "POST", "/api/ai-test/auth/register", { ...reg, level: 2, name: "علی رضا" });
ok("Urdu huroof mein (English nahi) naam → 400 (Urdu paigham)", r.status === 400 && ARABIC_SCRIPT.test(r.data.error), r.data);
r = await call(withLang("en"), "POST", "/api/ai-test/auth/register", { ...reg, level: 2, nameNative: "Ali" });
ok("ikhtiyari naam English mein → 400 (English paigham)", r.status === 400 && /Urdu \/ Arabic script/.test(r.data.error), r.data);
r = await call(jar(), "POST", "/api/ai-test/auth/register", { ...reg, level: 2, testLanguage: "fr" });
ok("ghalat test zaban → 400", r.status === 400, r.data);
r = await call(jar(), "POST", "/api/ai-test/auth/register", { ...reg, level: 3 });
ok("band level (3) → 400", r.status === 400, r.data);
r = await call(student, "POST", "/api/ai-test/auth/register", { ...reg, level: 2 });
ok("register (level 2)", r.status === 200, r.data);
r = await call(jar(), "POST", "/api/ai-test/auth/register", { name: "X Y", fatherName: "Z W", diplomaTypeId: diplomaId, technologyId: techId, level: 1, testLanguage: "en", email: "ali.e2e@example.com", password: "secret12", disclaimerAccepted: true });
ok("same email dobara → 409", r.status === 409);
const other = jar();
r = await call(other, "POST", "/api/ai-test/auth/login", { email: "ali.e2e@example.com", password: "wrong" });
ok("ghalat password → 401", r.status === 401);
r = await call(other, "POST", "/api/ai-test/auth/login", { email: "ALI.E2E@example.com", password: "secret12" });
ok("login (email case-insensitive)", r.status === 200);
r = await call(student, "GET", "/api/ai-test/me");
ok("me → stage payment + bank detail", r.data.state?.stage === "payment" && r.data.settings.accountNumber === "0123-4567890", r.data);
ok("me → level 2 + naam, 4 chalu level (AI hidayat nahi)", r.data.student.level === 2 && r.data.student.levelName === "لیول 2 — آسان" && r.data.levels.length === 4 && !JSON.stringify(r.data.levels).includes("difficulty"), r.data.student);
ok("me → native naam + test zaban ar + technology Urdu mein", r.data.student.nameNative === "علی رضا" && r.data.student.testLanguage === "ar" && r.data.student.technologyName === "کمپیوٹر انفارمیشن ٹیکنالوجی", r.data.student);
student.set("kq_lang", "en");
r = await call(student, "GET", "/api/ai-test/me");
ok("me (English) → level / technology English mein", r.data.student.levelName === "Level 2 — Elementary" && r.data.student.technologyName === "Computer Information Technology" && r.data.settings.portalTitle === "Prove Your Skills (e2e)", r.data.student);
student.set("kq_lang", "ur");
r = await call(student, "POST", "/api/ai-test/me/level", { level: 1 });
ok("student level badle (1)", r.status === 200 && r.data.level === 1, r.data);
r = await call(student, "POST", "/api/ai-test/me/level", { level: 3 });
ok("band level par badalna → 400", r.status === 400);
r = await call(student, "POST", "/api/ai-test/me/level", { level: 2, testLanguage: "xx" });
ok("ghalat test zaban badalna → 400", r.status === 400);
r = await call(student, "POST", "/api/ai-test/me/level", { level: 2 });
ok("level wapas 2 (zaban wahi ar)", r.status === 200 && r.data.testLanguage === "ar", r.data);
r = await call(student, "POST", "/api/ai-test/attempt/start");
ok("payment se pehle test start → 409", r.status === 409, r.status);
r = await call(student, "GET", "/api/ai-test/me");
ok("fees se pehle: shoba / level / zaban badal sakta (exam.mode change)", r.data.exam?.mode === "change" && r.data.exam?.technologyId === techId, r.data.exam);
r = await call(student, "POST", "/api/ai-test/me/exam", { technologyId: medicalTechId, level: 2, testLanguage: "ar" });
ok("doosra shoba chuna (Nursing Assistant)", r.status === 200 && r.data.mode === "change", r.data);
r = await call(student, "GET", "/api/ai-test/me");
ok("me → naya shoba + program", r.data.exam?.technologyId === medicalTechId && r.data.student.technologyName === "Nursing Assistant", r.data.student);
r = await call(student, "POST", "/api/ai-test/me/exam", { technologyId: "nahi-hai", level: 2, testLanguage: "ar" });
ok("ghalat shoba → 400", r.status === 400, r.data);
r = await call(student, "POST", "/api/ai-test/me/exam", { technologyId: techId, level: 2, testLanguage: "ar" });
ok("wapas Computer Information Technology", r.status === 200, r.data);

console.log("\n▶ Payment: slip + discount + reject");
r = await call(student, "POST", "/api/ai-test/discount", { code: "half" });
ok("HALF → 500 baqi", r.data.amountDue === 500, r.data);
const png = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));
let form = new FormData(); form.set("slip", new Blob([Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')], { type: "image/png" }), "slip.png");
r = await call(student, "POST", "/api/ai-test/payment", form);
ok("script wali SVG slip (naam / type .png) → rad (asal bytes se jaanch)", r.status === 400, r.data);
form = new FormData(); form.set("code", "HALF"); form.set("slip", new Blob([png], { type: "image/png" }), "slip.png");
r = await call(student, "POST", "/api/ai-test/payment", form);
ok("slip jama (50% code)", r.status === 200 && r.data.autoApproved === false, r.data);
r = await call(student, "GET", "/api/ai-test/me");
ok("me → payment_pending", r.data.state.stage === "payment_pending", r.data.state);
r = await call(admin, "GET", "/api/admin/ai-test/payments?status=pending");
const pay = r.data.payments?.find((p) => p.student.email === "ali.e2e@example.com");
ok("admin pending list mein + amount 500", pay && pay.amountDue === 500 && pay.hasSlip, r.data);
r = await call(admin, "GET", `/api/admin/ai-test/payments/${pay.id}/slip`, undefined, { raw: true });
ok("admin slip dekh sakta (bytes same)", r.status === 200 && r.data.length === png.length, r.status);
r = await call(admin, "PATCH", `/api/admin/ai-test/payments/${pay.id}`, { action: "reject", note: "Slip saaf nahi" });
ok("reject", r.status === 200, r.data);
r = await call(student, "GET", "/api/ai-test/me");
ok("me → payment + reject wajah", r.data.state.stage === "payment" && r.data.state.lastPaymentRejected && r.data.latestPayment.adminNote === "Slip saaf nahi", r.data);
r = await call(admin, "GET", "/api/admin/ai-test/codes");
ok("reject par HALF ki entry wapas (0)", r.data.codes.find((c) => c.code === "HALF").usedCount === 0);
form = new FormData(); form.set("code", "FULL100");
r = await call(student, "POST", "/api/ai-test/payment", form);
ok("FULL100 → slip ke baghair auto approve", r.status === 200 && r.data.autoApproved === true, r.data);
r = await call(student, "GET", "/api/ai-test/me");
ok("me → ready (Click to Test)", r.data.state.stage === "ready" && r.data.state.attemptsLeft === 2, r.data.state);
r = await call(admin, "GET", "/api/admin/ai-test/codes");
ok("FULL100 entries 1/1", r.data.codes.find((c) => c.code === "FULL100").usedCount === 1);

console.log("\n▶ Test attempt 1 (asal AI, Arabic)");
let s = Date.now();
r = await call(student, "POST", "/api/ai-test/attempt/start");
const aiMs = Date.now() - s;
const att = r.data.attempt;
ok(`AI sawal bane — level 2 ki tadaad 2 + 4 (${(aiMs / 1000).toFixed(1)}s)`, r.status === 200 && att?.shortQuestions.length === 2 && att?.mcqs.length === 4 && att?.levelName === "لیول 2 — آسان", r.data);
ok("student ko sahih jawab / expected answer NAHI gaya", !JSON.stringify(r.data).includes("correctIndex") && !JSON.stringify(r.data).includes("expectedAnswer"));
ok("sawal Arabic (Arabic huroof) mein", att && ARABIC_SCRIPT.test(att.shortQuestions[0].question) && ARABIC_SCRIPT.test(att.mcqs[0].question), att?.mcqs?.[0]);
if (att) { console.log("     Q1:", att.shortQuestions[0].question); console.log("     MCQ1:", att.mcqs[0].question, "|", att.mcqs[0].options.join(" / ")); }
s = Date.now();
r = await call(student, "POST", "/api/ai-test/attempt/language", { attemptId: att.id, language: "en" });
ok(
  `test ke dauran zaban ar → en (${((Date.now() - s) / 1000).toFixed(1)}s): wahi sawal English mein, jawab ki kunji nahi`,
  r.status === 200 && r.data.attempt?.language === "en" && r.data.attempt.shortQuestions.length === 2 && r.data.attempt.mcqs.length === 4 && !ARABIC_SCRIPT.test(r.data.attempt.mcqs[0].question) && r.data.attempt.mcqs[0].options.length === 4 && !JSON.stringify(r.data).includes("correctIndex"),
  r.data
);
if (r.data.attempt) console.log("     MCQ1 (en):", r.data.attempt.mcqs[0].question);
s = Date.now();
r = await call(student, "POST", "/api/ai-test/attempt/language", { attemptId: att.id, language: "ar" });
ok(`wapas Arabic: asal sawal, AI dobara nahi (${Date.now() - s} ms)`, r.status === 200 && r.data.attempt?.language === "ar" && r.data.attempt.mcqs[0].question === att.mcqs[0].question && Date.now() - s < 3000, r.data.attempt?.language);
r = await call(student, "POST", "/api/ai-test/attempt/language", { attemptId: att.id, language: "xx" });
ok("ghalat zaban → 400", r.status === 400);
r = await call(student, "POST", "/api/ai-test/me/exam", { technologyId: medicalTechId, level: 2, testLanguage: "ar" });
ok("jari test mein shoba badalna → 409", r.status === 409, r.data);
r = await call(student, "POST", "/api/ai-test/me/level", { level: 5 });
ok("jari test mein level badalna → 409", r.status === 409, r.data);
r = await call(student, "POST", "/api/ai-test/attempt/start");
ok("dobara start → wahi attempt (resume, naya segment 1)", r.data.attempt?.id === att.id && r.data.segment === 1, r.data);
r = await call(student, "POST", "/api/ai-test/attempt/progress", { attemptId: att.id, step: 3, events: [{ seg: 0, t: 400, type: "id", index: 0 }, { seg: 0, t: 1200, type: "short", index: 0 }], mcqAnswers: [0, null, null, null] });
ok("progress save", r.status === 200, r.data);
const chunk1 = new Uint8Array(3000).map((_, i) => i % 251), chunk2 = new Uint8Array(2000).map((_, i) => (i * 7) % 251);
r = await call(student, "POST", `/api/ai-test/attempt/chunk?attemptId=${att.id}&seg=0&seq=0`, chunk1, { headers: { "content-type": "video/webm" } });
ok("recording tukda 1 upload", r.status === 200, r.data);
r = await call(student, "POST", `/api/ai-test/attempt/chunk?attemptId=${att.id}&seg=1&seq=0`, chunk2, { headers: { "content-type": "video/webm" } });
ok("recording tukda 2 (segment 1) upload", r.status === 200, r.data);
r = await call(student, "POST", `/api/ai-test/attempt/chunk?attemptId=${att.id}&seg=5&seq=0`, chunk2, { headers: { "content-type": "video/webm" } });
ok("ghalat segment → 400", r.status === 400);
r = await call(student, "POST", "/api/ai-test/attempt/submit", { attemptId: att.id, mcqAnswers: [0, 1, 2, 3], events: [{ seg: 1, t: 5000, type: "mcq", index: 0 }] });
ok("submit", r.status === 200 && r.data.score === undefined, r.data);
r = await call(student, "GET", "/api/ai-test/me");
ok("me → under_review (score student ko nahi)", r.data.state.stage === "under_review" && !JSON.stringify(r.data).includes("mcqScore"), r.data.state);
r = await call(student, "POST", "/api/ai-test/me/level", { level: 5 });
ok("review ke dauran level badalna → 409", r.status === 409, r.data);

console.log("\n▶ Admin review + natija");
r = await call(admin, "GET", "/api/admin/ai-test/attempts?status=submitted");
const row = r.data.attempts?.find((a) => a.id === att.id);
ok("review list mein + level 2 + zaban ar", row && row.level === 2 && row.levelName === "لیول 2 — آسان" && row.language === "ar" && r.data.pendingReview >= 1, r.data);
r = await call(admin, "GET", `/api/admin/ai-test/attempts/${att.id}`);
const detail = r.data.attempt;
ok("detail: level + AI ko di gayi hidayat", detail.level === 2 && detail.levelDifficulty === L2_DIFF, { level: detail.level, diff: detail.levelDifficulty });
ok(`detail: AI ne sawalon ka jaiza liya (${detail.aiModel})`, /AI jaiza: \d+ sawal check/.test(detail.aiModel), detail.aiModel);
ok("detail: expected answers + correctIndex + 2 chunks + events", detail.shortQuestions[0].expectedAnswer && typeof detail.mcqs[0].correctIndex === "number" && detail.chunks.length === 2 && detail.events.length >= 2, detail?.chunks);
ok("detail: shanakhti card dikhane ka lamha darj (event id)", detail.events.some((event) => event.type === "id" && event.t === 400), detail.events);
ok("detail: examiner ka expected answer English mein", !ARABIC_SCRIPT.test(detail.shortQuestions[0].expectedAnswer), detail.shortQuestions[0].expectedAnswer);
const expected = detail.mcqs.reduce((n, m, i) => n + ([0, 1, 2, 3][i] === m.correctIndex ? 1 : 0), 0);
ok(`score khud bana (${detail.mcqScore}/${detail.mcqTotal})`, detail.mcqScore === expected && detail.mcqTotal === 4);
r = await call(admin, "GET", `/api/admin/ai-test/attempts/${att.id}/chunk?chunkId=${detail.chunks[0].id}`, undefined, { raw: true });
ok("recording tukda wapas (bytes same)", r.status === 200 && r.data.length === 3000 && r.data[10] === chunk1[10]);
r = await call(admin, "POST", `/api/admin/ai-test/attempts/${att.id}/decide`, { result: "failed", failReason: "Jawab adhoore the" });
ok("FAIL declare + recording delete", r.status === 200 && r.data.recording.deleted === 2 && r.data.recording.failed === 0, r.data);
r = await call(admin, "GET", `/api/admin/ai-test/attempts/${att.id}`);
ok("recordingDeleted + chunks 0", r.data.attempt.recordingDeleted === true && r.data.attempt.chunks.length === 0);
r = await call(student, "POST", `/api/ai-test/attempt/chunk?attemptId=${att.id}&seg=0&seq=9`, chunk2, { headers: { "content-type": "video/webm" } });
ok("natija ke baad chunk → 409", r.status === 409);
r = await call(student, "GET", "/api/ai-test/me");
ok("me → ready (usi fees mein dobara) + fail wajah", r.data.state.stage === "ready" && r.data.state.isRetake && r.data.student.resultReason === "Jawab adhoore the", r.data);

console.log("\n▶ Attempt 2 (retake, level 5 English) → Pass → certificate → verify → revoke");
r = await call(student, "POST", "/api/ai-test/me/level", { level: 5, testLanguage: "en" });
ok("fail ke baad level (5) aur zaban (en) badle", r.status === 200 && r.data.testLanguage === "en", r.data);
s = Date.now();
r = await call(student, "POST", "/api/ai-test/attempt/start");
const att2 = r.data.attempt;
const l5ms = Date.now() - s;
ok(`level 5 AI sawal 8 + 15, 55s ke andar (${(l5ms / 1000).toFixed(1)}s)`, r.status === 200 && att2 && att2.id !== att.id && att2.shortQuestions.length === 8 && att2.mcqs.length === 15 && l5ms < 55_000, r.data);
ok("sawal English mein", att2 && !ARABIC_SCRIPT.test(att2.shortQuestions[0].question + att2.mcqs[0].question), att2?.mcqs?.[0]);
if (att2) { console.log("     L5 Q1:", att2.shortQuestions[0].question); console.log("     L5 MCQ1:", att2.mcqs[0].question, "|", att2.mcqs[0].options.join(" / ")); }
if (att2) {
  const overlap = att2.shortQuestions.filter((q) => att.shortQuestions.some((p) => p.question === q.question)).length;
  ok(`pichle sawal repeat nahi (${overlap} same)`, overlap <= 1);
  r = await call(student, "POST", "/api/ai-test/attempt/submit", { attemptId: att2.id, mcqAnswers: att2.mcqs.map(() => 1) });
  r = await call(admin, "GET", `/api/admin/ai-test/attempts/${att2.id}`);
  ok("attempt 2 admin ko level 5 + 15 MCQ + zaban en", r.data.attempt.level === 5 && r.data.attempt.mcqTotal === 15 && r.data.attempt.levelName.includes("5") && r.data.attempt.language === "en", r.data.attempt?.level);
  r = await call(admin, "POST", `/api/admin/ai-test/attempts/${att2.id}/decide`, { result: "passed" });
  ok("Pass bina shanakhti card ki tasdeeq → 400", r.status === 400, r.data);
  r = await call(admin, "POST", `/api/admin/ai-test/attempts/${att2.id}/decide`, { result: "passed", idChecked: true });
  const code = r.data.certificate;
  ok(`PASS → certificate jari (${code})`, r.status === 200 && /^KQ-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(code || "") && !r.data.certificateError, r.data);
  r = await call(student, "GET", "/api/ai-test/me");
  const cert = r.data.certificate;
  ok("me → passed + certificate (valid, link, teeno zabanon ke naam)", r.data.state.stage === "passed" && cert?.code === code && cert.status === "valid" && cert.verifyUrl === `https://127.0.0.1/verify/${code}` && cert.holderName === "Ali Raza" && cert.holderNameNative === "علی رضا" && cert.texts.ar.technology === "تقنية معلومات الحاسوب" && cert.texts.en.level === "Level 5 — Expert", cert);
  ok("pass → naye test ka option (exam.mode new) + certificates ki fehrist", r.data.exam?.mode === "new" && r.data.certificates?.some((item) => item.code === code && item.valid), { exam: r.data.exam, certificates: r.data.certificates });
  r = await call(student, "POST", "/api/ai-test/me/level", { level: 1 });
  ok("pass ke baad level badalna → 409", r.status === 409);
  r = await call(student, "GET", "/kabiliq/ur/dashboard");
  ok("dashboard page (pass) 200", r.status === 200, r.status);
  ok("technical diploma: certificate par 'license nahi' wali line nahi", cert.medical === false, cert);
  r = await call(jar(), "GET", `/verify/${code}`, undefined, from("AE", { base: DOMAIN_BASE }));
  ok("certificate ka link (QR): UAE → Arabic", r.status === 307 && where(r.res) === `/ar/verify/${code}`, where(r.res));
  r = await call(jar(), "GET", `/verify/${code}`, undefined, from("PK", { base: DOMAIN_BASE }));
  ok("certificate ka link (QR): Pakistan → Urdu", where(r.res) === `/ur/verify/${code}`, where(r.res));
  r = await call(jar(), "GET", `/verify/${code}`, undefined, from("DE", { base: DOMAIN_BASE }));
  ok("certificate ka link (QR): baqi dunya → English", where(r.res) === `/en/verify/${code}`, where(r.res));
  r = await call(jar(), "GET", `/en/verify/${code.toLowerCase().replace(/-/g, " ")}`, undefined, { base: DOMAIN_BASE });
  ok("verify (test domain, chhote huroof / spaces) → Valid + naam", r.status === 200 && r.data.includes("Valid certificate") && r.data.includes("Ali Raza") && r.data.includes(code) && (r.res.headers.get("x-robots-tag") || "").includes("noindex"), r.status);
  ok("verify (technical): 'license nahi' wali line nahi", !r.data.includes("legal permission to practise in any medical"));
  r = await call(jar(), "GET", `/kabiliq/ar/verify/${code}`);
  ok("verify (main /kabiliq/ar, Arabic) → native naam bhi + noindex meta", r.status === 200 && r.data.includes("علی رضا") && r.data.includes('lang="ar"') && r.data.includes('<meta name="robots" content="noindex, nofollow"'), r.status);
  r = await call(jar(), "GET", "/kabiliq/en/verify/KQ-0000-0000-0000");
  ok("ghalat number → not found", r.status === 200 && r.data.includes("Certificate not found"), r.status);
  r = await call(jar(), "GET", "/kabiliq/en/verify/hello");
  ok("adhoora number → format paigham", r.data.includes("complete certificate number"), r.status);
  r = await call(jar(), "GET", "/en/verify", undefined, { base: DOMAIN_BASE });
  ok("verify form (test domain) 200 + index ho sakta", r.status === 200 && r.data.includes("Certificate verification") && !r.res.headers.get("x-robots-tag"), r.status);
  r = await call(admin, "GET", `/api/admin/ai-test/certificates?q=${code.slice(3, 7).toLowerCase()}`);
  const certRow = r.data.certificates?.find((item) => item.view.code === code);
  ok("admin certificates list (adhoore number se talash)", Boolean(certRow) && r.data.total >= 1 && r.data.missing.length === 0, r.data);
  r = await call(admin, "GET", "/api/admin/ai-test/attempts?status=passed");
  ok("attempts list mein certificate number", r.data.attempts?.find((a) => a.id === att2.id)?.certificate?.code === code);
  r = await call(admin, "POST", "/api/admin/ai-test/certificates", { attemptId: att.id });
  ok("Fail test ka certificate → 400", r.status === 400, r.data);
  r = await call(admin, "POST", `/api/admin/ai-test/attempts/${att2.id}/decide`, { result: "failed", failReason: "Dobara jaanch" });
  r = await call(jar(), "GET", `/kabiliq/en/verify/${code}`);
  ok("natija Fail → certificate Revoked (number wahi)", r.data.includes("Certificate revoked") && r.data.includes(code));
  r = await call(admin, "POST", `/api/admin/ai-test/attempts/${att2.id}/decide`, { result: "passed", idChecked: true });
  ok("dobara Pass → wahi number, phir valid", r.data.certificate === code, r.data);
  r = await call(admin, "PATCH", `/api/admin/ai-test/certificates/${certRow.id}`, { action: "revoke" });
  ok("revoke bina wajah → 400", r.status === 400);
  r = await call(admin, "PATCH", `/api/admin/ai-test/certificates/${certRow.id}`, { action: "revoke", reason: "e2e: ghalat maloomat" });
  r = await call(jar(), "GET", `/kabiliq/en/verify/${code}`);
  ok("admin revoke → verify par Revoked, wajah public nahi", r.data.includes("Certificate revoked") && !r.data.includes("ghalat maloomat"));
  r = await call(admin, "PATCH", `/api/admin/ai-test/certificates/${certRow.id}`, { action: "restore" });
  ok("restore → valid", r.status === 200);
  r = await call(admin, "PATCH", `/api/admin/ai-test/students/${detail.student.id}`, { name: "Ali Raza Khan" });
  r = await call(admin, "PATCH", `/api/admin/ai-test/certificates/${certRow.id}`, { action: "refresh" });
  r = await call(jar(), "GET", `/kabiliq/en/verify/${code}`);
  ok("naam badla + Details refresh → certificate par naya naam, number wahi", r.data.includes("Ali Raza Khan") && r.data.includes("Valid certificate"));
  // Diploma ko medical kar dein → Details refresh ke baad certificate / verify par line aa jaye.
  r = await call(admin, "PATCH", `/api/admin/ai-test/diplomas/${diplomaId}`, { field: "medical" });
  ok("diploma ka shoba medical (naam ke tarjume wahi)", r.data.diploma?.i18n?.field === "medical" && r.data.diploma?.i18n?.ur?.name === "ڈی اے ای", r.data);
  r = await call(jar(), "GET", `/kabiliq/en/verify/${code}`);
  ok("shoba badla magar refresh nahi → purana certificate wesa hi", !r.data.includes("legal permission to practise in any medical"));
  r = await call(admin, "PATCH", `/api/admin/ai-test/certificates/${certRow.id}`, { action: "refresh" });
  r = await call(jar(), "GET", `/kabiliq/en/verify/${code}`);
  ok("medical diploma: verify par 'license nahi' wali line", r.data.includes("legal permission to practise in any medical or health field") && r.data.includes("Valid certificate"));
  r = await call(student, "GET", "/api/ai-test/me");
  ok("medical diploma: student ke certificate par bhi (medical: true)", r.data.certificate?.medical === true, r.data.certificate);
  r = await call(admin, "PATCH", `/api/admin/ai-test/diplomas/${diplomaId}`, { field: "technical" });
  r = await call(admin, "PATCH", `/api/admin/ai-test/certificates/${certRow.id}`, { action: "refresh" });
  r = await call(jar(), "GET", `/kabiliq/en/verify/${code}`);
  ok("wapas technical + refresh → line hat gayi", !r.data.includes("legal permission to practise in any medical") && r.data.includes("Valid certificate"));
  r = await call(admin, "PATCH", `/api/admin/ai-test/students/${detail.student.id}`, { name: "علی" });
  ok("admin: Urdu huroof mein naam → 400", r.status === 400, r.data);
  globalThis.__kqCode = code;
  globalThis.__kqAttempt = att2.id;
  r = await call(admin, "POST", `/api/admin/ai-test/attempts/${att2.id}/decide`, { result: "failed", failReason: "" });
  ok("attempt 2 aakhir mein fail (aage ka flow)", r.status === 200);
}
r = await call(student, "GET", "/api/ai-test/me");
ok("dono moqe khatam → payment (nayi fees)", r.data.state.stage === "payment" && r.data.state.isRetake, r.data.state);
r = await call(admin, "PATCH", `/api/admin/ai-test/students/${detail.student.id}`, { action: "grantAttempt" });
r = await call(student, "GET", "/api/ai-test/me");
ok("admin 'Moqa' → phir ready", r.data.state.stage === "ready", r.data.state);
r = await call(admin, "PATCH", `/api/admin/ai-test/students/${detail.student.id}`, { retakeBlocked: true });
r = await call(student, "GET", "/api/ai-test/me");
ok("admin 'dobara band' → blocked", r.data.state.stage === "blocked", r.data.state);

console.log("\n▶ Levels: ginti, AI check, default");
r = await call(admin, "GET", "/api/admin/ai-test/levels");
ok("levels: level 2 aur 5 par 1-1 test", r.data.levels[1].attempts === 1 && r.data.levels[4].attempts === 1, r.data.levels.map((l) => l.attempts));
r = await call(admin, "GET", "/api/admin/ai-test/students?q=ali.e2e");
ok("students list mein level", r.data.students?.[0]?.level === 5, r.data.students?.[0]);
r = await call(admin, "PATCH", `/api/admin/ai-test/students/${detail.student.id}`, { level: 4 });
ok("admin ne student ka level badla (4)", r.status === 200);
s = Date.now();
r = await call(admin, "POST", "/api/admin/ai-test/ai-preview", { technologyId: techId, level: 4 });
ok(`AI check level 4 → 6 + 13 (${((Date.now() - s) / 1000).toFixed(1)}s)`, r.status === 200 && r.data.level === 4 && r.data.shortQuestions.length === 6 && r.data.mcqs.length === 13, r.data);
ok(`AI check: jaiza ka khulasa (${r.data.reviewText})`, /AI jaiza: \d+ sawal check/.test(r.data.reviewText || "") && r.data.review?.checked >= 15, r.data.review);
s = Date.now();
r = await call(admin, "POST", "/api/admin/ai-test/ai-preview", { technologyId: techId, level: 1, language: "ar" });
ok(`AI check Arabic level 1 (${((Date.now() - s) / 1000).toFixed(1)}s)`, r.status === 200 && r.data.language === "ar" && ARABIC_SCRIPT.test(r.data.mcqs?.[0]?.question || ""), r.data);
s = Date.now();
r = await call(admin, "POST", "/api/admin/ai-test/translate", { texts: { text: "ٹیسٹ فیس صرف اسی اکاؤنٹ میں جمع کروائیں۔" }, targets: ["en", "ar"] });
ok(`Auto-translate ur → en + ar (${((Date.now() - s) / 1000).toFixed(1)}s)`, r.status === 200 && /fee/i.test(r.data.translations?.en?.text || "") && ARABIC_SCRIPT.test(r.data.translations?.ar?.text || ""), r.data);
r = await call(admin, "PATCH", "/api/admin/ai-test/levels/2", { i18n: { en: { name: "Level 2 — Easy (e2e)" } } });
ok("level ka English naam save", r.status === 200 && r.data.level.i18n?.en?.name === "Level 2 — Easy (e2e)", r.data);
r = await call(admin, "PATCH", "/api/admin/ai-test/levels/2", { reset: true });
ok("level 2 default par (4 + 7)", r.data.level?.shortCount === 4 && r.data.level?.mcqCount === 7 && r.data.level?.difficulty !== L2_DIFF, r.data);
r = await call(admin, "PATCH", "/api/admin/ai-test/levels/3", { isActive: true });

console.log("\n▶ Purana record delete (sirf recording + sawal / jawab)");
const tomorrow = new Date(Date.now() + 36 * 3600 * 1000).toISOString().slice(0, 10);
r = await call(admin, "POST", "/api/admin/ai-test/attempts/purge", { before: tomorrow, dryRun: true });
ok(`dry run: ${r.data.total} tests`, r.data.total === 2 && r.data.pendingReview === 0, r.data);
r = await call(admin, "POST", "/api/admin/ai-test/attempts/purge", { before: tomorrow });
ok("purge: 2 tests saaf, 0 baqi", r.data.deleted === 2 && r.data.remaining === 0, r.data);
r = await call(admin, "GET", "/api/admin/ai-test/attempts?status=failed");
const kept = r.data.attempts?.filter((a) => a.student.email === "ali.e2e@example.com") || [];
ok("purge ke baad bhi dono tests ka khulasa maujood (score, level, natija)", kept.length === 2 && kept.every((a) => a.status === "failed" && typeof a.mcqScore === "number" && a.mcqTotal > 0 && a.recordingDeleted === true), kept);
r = await call(admin, "GET", `/api/admin/ai-test/attempts/${att.id}`);
ok(
  "purge: sawal / jawab / recording nahi — fail ki wajah, score aur payment ka record mehfooz",
  r.data.attempt.shortQuestions.length === 0 && r.data.attempt.mcqs.length === 0 && r.data.attempt.events.length === 0 && r.data.attempt.chunks.length === 0 && r.data.attempt.failReason === "Jawab adhoore the" && r.data.attempt.mcqTotal === 4 && Boolean(r.data.attempt.payment),
  r.data.attempt
);
r = await call(admin, "POST", "/api/admin/ai-test/attempts/purge", { before: tomorrow, dryRun: true });
ok("dobara check: delete karne ko kuch nahi", r.data.total === 0, r.data);
r = await call(admin, "GET", "/api/admin/ai-test/payments?status=approved");
ok("payments ka record mehfooz", (r.data.payments || []).some((p) => p.student.email === "ali.e2e@example.com"), r.data.payments?.length);
r = await call(student, "GET", "/api/ai-test/me");
ok("purge ke baad bhi student ka haal wahi (blocked, wajah ke saath)", r.data.state.stage === "blocked" && r.data.student.name === "Ali Raza Khan", r.data.state);
if (globalThis.__kqCode) {
  r = await call(jar(), "GET", `/kabiliq/en/verify/${globalThis.__kqCode}`);
  ok("purge ke baad bhi certificate verify hota (Revoked)", r.data.includes(globalThis.__kqCode) && r.data.includes("Certificate revoked"));
  r = await call(admin, "GET", `/api/admin/ai-test/attempts/${globalThis.__kqAttempt}`);
  ok("purge: certificate test se juda hi raha (delete nahi)", r.data.attempt?.certificate?.code === globalThis.__kqCode, r.data.attempt?.certificate);
}

console.log("\n▶ Naya test doosre shobe mein (blocked → band; admin khole to chunao)");
r = await call(student, "GET", "/api/ai-test/me");
ok("blocked → kuch nahi badal sakta (exam.mode locked)", r.data.exam?.mode === "locked", r.data.exam);
r = await call(student, "POST", "/api/ai-test/me/exam", { technologyId: medicalTechId, level: 2, testLanguage: "en" });
ok("blocked → naya test 409 (sirf admin kholta hai)", r.status === 409, r.data);
r = await call(admin, "PATCH", `/api/admin/ai-test/students/${detail.student.id}`, { retakeBlocked: false });
r = await call(student, "GET", "/api/ai-test/me");
ok("admin ne khola → phir ready (diya hua moqa), chunao badal sakta", r.data.state.stage === "ready" && r.data.exam?.mode === "change", { state: r.data.state, exam: r.data.exam });
r = await call(student, "POST", "/api/ai-test/me/exam", { technologyId: medicalTechId, level: 2, testLanguage: "en" });
ok("shoba badla: Nursing Assistant, level 2", r.status === 200 && r.data.mode === "change", r.data);
r = await call(student, "GET", "/api/ai-test/me");
ok("shoba naya, moqa wahi", r.data.state.stage === "ready" && r.data.student.technologyName === "Nursing Assistant", r.data.state);
if (globalThis.__kqCode) {
  ok("purana certificate fehrist mein (Revoked hi)", r.data.certificates?.some((item) => item.code === globalThis.__kqCode && !item.valid), r.data.certificates);
  r = await call(jar(), "GET", `/kabiliq/en/verify/${globalThis.__kqCode}`);
  ok("naye test ke baad bhi purana certificate wahi shoba dikhata (Computer Information Technology)", r.data.includes("Computer Information Technology") && !r.data.includes("Nursing Assistant"));
}

console.log("\n▶ Admin pages + cleanup");
r = await call(admin, "GET", "/admin/kabiliq");
ok("/admin/kabiliq page 200", r.status === 200, r.status);
r = await call(admin, "GET", "/admin/ai-test?tab=certificates");
ok("purana /admin/ai-test → /admin/kabiliq", [307, 308].includes(r.status) && (r.res.headers.get("location") || "").includes("/admin/kabiliq"), r.status);
r = await call(admin, "DELETE", `/api/admin/ai-test/students/${detail.student.id}`);
ok("student delete (slip file bhi)", r.status === 200, r.data);
r = await call(student, "GET", "/api/ai-test/me");
ok("delete ke baad session → 401", r.status === 401);
if (globalThis.__kqCode) {
  r = await call(admin, "GET", `/api/admin/ai-test/certificates?q=${globalThis.__kqCode}`);
  ok("student delete ke baad certificate record baqi (verify ke liye)", r.data.certificates?.[0]?.studentId === null, r.data.certificates?.[0]);
}

console.log(`\n${passed} passed, ${failed} failed — ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
process.exit(failed ? 1 : 0);
