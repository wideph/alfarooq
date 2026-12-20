/**
 * Kabiliq Test module (andar ka naam ai-test) — logic tests (DB / network ke baghair).
 * Chalayein: npm run test:ai-test
 */
import { NextRequest } from "next/server";
import { computeDashboardState, scoreMcqs, type PaymentStateInput } from "../src/lib/ai-test/state";
import { computeDiscount, discountCodeProblem, normalizeDiscountCode } from "../src/lib/ai-test/discount";
import {
  QUESTION_BATCH_SIZE,
  buildQuestionPrompt,
  buildReviewPrompt,
  parseReview,
  reviewSummary,
  mergeUniqueQuestions,
  parseGeneratedQuestions,
  shuffleMcq,
  splitBatches,
} from "../src/lib/ai-test/questions";
import { DEFAULT_LEVELS, LEVEL_MCQ_MAX, levelText, parseLevel, publicLevels, resolveLevel } from "../src/lib/ai-test/levels";
import { localizedSettingsTexts, normalizeTestDomain, resolveAiTestSettings } from "../src/lib/ai-test/settings";
import { DICTS, LOCALES, formatDate, parseLocale } from "../src/lib/ai-test/i18n";
import { mergeI18n, pickName, pickText, readI18n } from "../src/lib/ai-test/content";
import { cleanName, isLatinName, isNativeName } from "../src/lib/ai-test/names";
import {
  CERT_ALPHABET,
  generateCertificateCode,
  normalizeCertificateCode,
} from "../src/lib/ai-test/certificate-code";
import { certificateView } from "../src/lib/ai-test/certificates";
import { buildImagePdf, pdfString } from "../src/lib/ai-test/pdf";
import { DEFAULT_TEXTS, TEST_LANGUAGE_TO_QUESTION } from "../src/lib/ai-test/texts";
import { localePrefix, localizedPath, portalInnerPath, splitLocalePath } from "../src/lib/ai-test/locale-path";
import { absoluteUrl, jsonLd, languageAlternates } from "../src/lib/ai-test/seo";
import type { AiTestCertificate, AiTestSettings } from "@prisma/client";

// Dictionary ka dhancha: har key ki qisam (string / function / array lambai).
function shape(value: unknown, path = ""): string[] {
  if (typeof value === "function") return [`${path}:fn${value.length}`];
  if (typeof value === "string") return [`${path}:str`];
  if (Array.isArray(value)) return [`${path}:arr${value.length}`, ...value.flatMap((item, index) => shape(item, `${path}[${index}]`))];
  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .flatMap((key) => shape((value as Record<string, unknown>)[key], path ? `${path}.${key}` : key));
  }
  return [`${path}:${typeof value}`];
}

function emptyStrings(value: unknown, path = ""): string[] {
  if (typeof value === "string") return value.trim() ? [] : [path];
  if (Array.isArray(value)) return value.flatMap((item, index) => emptyStrings(item, `${path}[${index}]`));
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, item]) => emptyStrings(item, path ? `${path}.${key}` : key));
  }
  return [];
}

let passed = 0;
let failed = 0;

function check(name: string, condition: unknown, detail?: unknown) {
  if (condition) {
    passed += 1;
    console.log(`  ✅ ${name}`);
  } else {
    failed += 1;
    console.log(`  ❌ ${name}`, detail ?? "");
  }
}

const now = new Date("2026-12-17T10:00:00Z");
const student = { isActive: true, testAllowed: false, retakeBlocked: false, resultStatus: "none" };
const pay = (over: Partial<PaymentStateInput> = {}): PaymentStateInput => ({
  id: "p1",
  status: "approved",
  attemptsAllowed: 2,
  attemptsUsed: 0,
  createdAt: new Date("2026-12-16T10:00:00Z"),
  ...over,
});

async function main() {
  console.log("\n▶ Dashboard state");
  check("naya student → payment", computeDashboardState({ student, payments: [], attempts: [], now }).stage === "payment");
  check(
    "slip pending → payment_pending",
    computeDashboardState({ student, payments: [pay({ status: "pending" })], attempts: [], now }).stage === "payment_pending"
  );
  check(
    "approved lekin admin ne allow band → waiting_allow",
    computeDashboardState({ student, payments: [pay()], attempts: [], now }).stage === "waiting_allow"
  );
  const ready = computeDashboardState({ student: { ...student, testAllowed: true }, payments: [pay()], attempts: [], now });
  check("approved + allowed → ready", ready.stage === "ready" && ready.paymentId === "p1" && ready.attemptsLeft === 2);
  check(
    "test jari → in_progress",
    computeDashboardState({
      student: { ...student, testAllowed: true },
      payments: [pay({ attemptsUsed: 1 })],
      attempts: [{ id: "a1", status: "in_progress", startedAt: new Date(now.getTime() - 10 * 60 * 1000) }],
      now,
    }).stage === "in_progress"
  );
  check(
    "3 ghante purana adhoora → in_progress nahi",
    computeDashboardState({
      student: { ...student, testAllowed: true, resultStatus: "pending" },
      payments: [pay({ attemptsUsed: 1 })],
      attempts: [{ id: "a1", status: "in_progress", startedAt: new Date(now.getTime() - 4 * 60 * 60 * 1000) }],
      now,
    }).stage === "under_review"
  );
  check(
    "jama → under_review",
    computeDashboardState({ student: { ...student, testAllowed: true, resultStatus: "pending" }, payments: [pay({ attemptsUsed: 1 })], attempts: [], now }).stage ===
      "under_review"
  );
  const retake = computeDashboardState({
    student: { ...student, testAllowed: true, resultStatus: "failed" },
    payments: [pay({ attemptsUsed: 1 })],
    attempts: [],
    now,
  });
  check("fail + usi fees mein moqa → ready (retake)", retake.stage === "ready" && retake.isRetake && retake.attemptsLeft === 1);
  check(
    "fail + dobara band → blocked",
    computeDashboardState({
      student: { ...student, testAllowed: true, resultStatus: "failed", retakeBlocked: true },
      payments: [pay({ attemptsUsed: 1 })],
      attempts: [],
      now,
    }).stage === "blocked"
  );
  const exhausted = computeDashboardState({
    student: { ...student, testAllowed: true, resultStatus: "failed" },
    payments: [pay({ attemptsUsed: 2 })],
    attempts: [],
    now,
  });
  check("dono moqe khatam → nayi fees (payment)", exhausted.stage === "payment" && exhausted.isRetake);
  check(
    "pass → passed (aur kuch nahi)",
    computeDashboardState({ student: { ...student, testAllowed: true, resultStatus: "passed" }, payments: [pay({ attemptsUsed: 1 })], attempts: [], now }).stage ===
      "passed"
  );
  const rejected = computeDashboardState({ student, payments: [pay({ status: "rejected" })], attempts: [], now });
  check("slip reject → payment + lastPaymentRejected", rejected.stage === "payment" && rejected.lastPaymentRejected);
  check(
    "account band → blocked",
    computeDashboardState({ student: { ...student, isActive: false }, payments: [], attempts: [], now }).stage === "blocked"
  );

  console.log("\n▶ Discount");
  check("100% → 0 baqi", computeDiscount(1000, "percent", 100).amountDue === 0);
  check("25% → 750", computeDiscount(1000, "percent", 25).amountDue === 750);
  check("Rs 300 → 700", computeDiscount(1000, "amount", 300).amountDue === 700);
  check("raqam fees se zyada → 0 (manfi nahi)", computeDiscount(1000, "amount", 5000).amountDue === 0);
  check("code normalize", normalizeDiscountCode(" free 20 ") === "FREE20");
  const code = { isActive: true, expiresAt: null, usedCount: 0, maxUses: 2 };
  check("chalu code theek", discountCodeProblem(code, now) === null);
  check("entries khatam → codeUsedUp", discountCodeProblem({ ...code, usedCount: 2 }, now) === "codeUsedUp");
  check("expire → codeExpired", discountCodeProblem({ ...code, expiresAt: new Date("2026-01-01") }, now) === "codeExpired");
  check("band → codeInvalid", discountCodeProblem({ ...code, isActive: false }, now) === "codeInvalid");
  check("nahi mila → codeInvalid", discountCodeProblem(null, now) === "codeInvalid");

  console.log("\n▶ AI jawab parse / MCQ");
  const raw = JSON.stringify({
    shortQuestions: [1, 2, 3, 4, 5, 6].map((n) => ({ question: `Q${n}?`, expectedAnswer: `A${n}` })),
    mcqs: [
      { question: "M1", options: ["a", "b", "c", "d"], correctIndex: 2 },
      { question: "bad", options: ["x", "x", "y", "z"], correctIndex: 0 },
      { question: "M2", options: ["a", "b", "c", "d"], correctIndex: 0 },
      { question: "M3", options: ["a", "b", "c", "d"], correctIndex: 3 },
      { question: "bad2", options: ["a", "b"], correctIndex: 5 },
      { question: "M4", options: ["a", "b", "c", "d"], correctIndex: 1 },
      { question: "M5", options: ["p", "q", "r", "s"], correctIndex: 0 },
    ],
  });
  const parsed = parseGeneratedQuestions("```json\n" + raw + "\n```", 5, 5);
  check("5 short (zyada kaate)", parsed.shortQuestions.length === 5);
  check("5 MCQ (kharab chhode)", parsed.mcqs.length === 5 && !parsed.mcqs.some((m) => m.question.startsWith("bad")));
  check(
    "shuffle ke baad sahih jawab wahi option",
    parsed.mcqs[0].options[parsed.mcqs[0].correctIndex] === "c" && parsed.mcqs[4].options[parsed.mcqs[4].correctIndex] === "p"
  );
  let shuffleOk = true;
  for (let index = 0; index < 200; index += 1) {
    const mcq = shuffleMcq({ question: "q", options: ["w", "x", "y", "z"], correctIndex: 1 });
    if (mcq.options[mcq.correctIndex] !== "x" || new Set(mcq.options).size !== 4) shuffleOk = false;
  }
  check("shuffle 200 dafa — sahih jawab hamesha sahi", shuffleOk);
  let threw = false;
  try {
    parseGeneratedQuestions(JSON.stringify({ shortQuestions: [{ question: "a" }], mcqs: [] }), 5, 5);
  } catch {
    threw = true;
  }
  check("kam sawal → error (dobara koshish)", threw);
  check("score", scoreMcqs([{ correctIndex: 1 }, { correctIndex: 0 }, { correctIndex: 2 }], [1, 2, null]) === 1);
  const shortOnly = parseGeneratedQuestions(raw, 3, 0);
  check("sirf short hissa (MCQ 0)", shortOnly.shortQuestions.length === 3 && shortOnly.mcqs.length === 0);
  const mcqOnly = parseGeneratedQuestions(raw, 0, 4);
  check("sirf MCQ hissa (short 0)", mcqOnly.shortQuestions.length === 0 && mcqOnly.mcqs.length === 4);
  const dup = parseGeneratedQuestions(
    JSON.stringify({
      mcqs: [
        { question: "Same?", options: ["a", "b", "c", "d"], correctIndex: 0 },
        { question: "same?", options: ["e", "f", "g", "h"], correctIndex: 1 },
        { question: "Other?", options: ["a", "b", "c", "d"], correctIndex: 2 },
      ],
    }),
    0,
    2
  );
  check("dohraya hua sawal chhoda", dup.mcqs.length === 2 && dup.mcqs[1].question === "Other?");

  console.log("\n▶ Levels (1 aasaan … 5 mushkil)");
  const totals = DEFAULT_LEVELS.map((item) => item.shortCount + item.mcqCount);
  check("default: har agle level mein zyada sawal", totals.every((total, index) => index === 0 || total > totals[index - 1]), totals);
  check("5 level, 1 se 5", DEFAULT_LEVELS.map((item) => item.level).join() === "1,2,3,4,5");
  check("parseLevel", parseLevel("3") === 3 && parseLevel(0) === null && parseLevel(6) === null && parseLevel("x") === null && parseLevel(2.5) === null);
  const custom = resolveLevel(
    { level: 4, name: " ", studentNote: "Note", difficulty: "", shortCount: 0, mcqCount: 99, isActive: false, i18n: {} },
    4
  );
  check(
    "khali naam / hidayat → default, tadaad hadd mein",
    custom.name === DEFAULT_LEVELS[3].name &&
      custom.difficulty === DEFAULT_LEVELS[3].difficulty &&
      custom.shortCount === DEFAULT_LEVELS[3].shortCount &&
      custom.mcqCount === LEVEL_MCQ_MAX &&
      custom.studentNote === "Note"
  );
  check("row na ho → default", resolveLevel(null, 2).mcqCount === DEFAULT_LEVELS[1].mcqCount);
  const shown = publicLevels([custom, resolveLevel(null, 1)], "ur");
  check("student ko sirf chalu level, AI hidayat ke baghair", shown.length === 1 && shown[0].level === 1 && !("difficulty" in shown[0]));
  const request = {
    diplomaName: "DAE",
    technologyName: "Electrical",
    language: "english" as const,
    level: 5,
    difficulty: "Very hard expert scenarios",
    shortCount: 8,
    mcqCount: 15,
  };
  const shortPrompt = buildQuestionPrompt(request, "short");
  const mcqPrompt = buildQuestionPrompt(request, "mcq");
  check(
    "prompt: level + hidayat + Pakistan",
    shortPrompt.user.includes("Test level: 5 of 5") &&
      shortPrompt.user.includes("Very hard expert scenarios") &&
      shortPrompt.system.includes("Pakistan")
  );
  check(
    "prompt: short hissa sirf short, MCQ hissa sirf MCQ",
    shortPrompt.user.includes("exactly 8 short") &&
      !shortPrompt.user.includes("multiple-choice") &&
      mcqPrompt.user.includes("exactly 15 multiple-choice") &&
      !mcqPrompt.user.includes("shortQuestions")
  );

  const arabicShort = buildQuestionPrompt({ ...request, language: "arabic" }, "short").user;
  check(
    "Arabic test: sawal Arabic mein, examiner ka jawab English mein",
    arabicShort.includes("Modern Standard Arabic") && arabicShort.includes('ALWAYS write "expectedAnswer" in simple English')
  );
  check("English test: exception line nahi", !shortPrompt.user.includes("Exception:") && !buildQuestionPrompt({ ...request, language: "arabic" }, "mcq").user.includes("Exception:"));

  console.log("\n▶ Sakht qaide + AI ka jaiza");
  check(
    "prompt: sirf Pakistani nisab, ghar se kuch nahi, har paper naya",
    shortPrompt.system.includes("never invent facts") &&
      shortPrompt.user.includes("Pakistani curriculum of this technology") &&
      shortPrompt.user.includes("two candidates must not get the same paper")
  );
  check(
    "prompt: MCQ — 4 options, ek hi sahi, 'all of the above' mana",
    mcqPrompt.user.includes("exactly ONE correct") && mcqPrompt.user.includes("all of the above")
  );
  const focusFirst = buildQuestionPrompt(request, "mcq", undefined, () => 0).user;
  const focusLast = buildQuestionPrompt(request, "mcq", undefined, (max) => max - 1).user;
  check(
    "har paper ko syllabus ke alag pehlu (focus)",
    focusFirst.includes("extra weight to: definitions and basic terms") && !focusLast.includes("extra weight to: definitions and basic terms")
  );
  const manyOld = Array.from({ length: 200 }, (_, index) => `Old question number ${index}?`);
  const capped = buildQuestionPrompt({ ...request, avoidQuestions: manyOld }, "short").user;
  check("pichle sawal prompt mein (hadd 90)", capped.includes("Old question number 89?") && !capped.includes("Old question number 90?"));
  const draft = [
    { question: "Unit of resistance?", options: ["Volt", "Ohm", "Watt", "Farad"], correctIndex: 1 },
    { question: "Unit of current?", options: ["Ampere", "Ohm", "Watt", "Farad"], correctIndex: 0 },
    { question: "Garbled ??", options: ["a", "b", "c", "d"], correctIndex: 2 },
  ];
  const reviewPrompt = buildReviewPrompt({ ...request, avoidQuestions: ["Old question?"] }, "mcq", draft);
  check(
    "jaiza prompt: draft + nishan zada jawab + pichle sawal + Pakistan ka nisab",
    reviewPrompt.user.includes("Marked correct: 2") &&
      reviewPrompt.user.includes("- Old question?") &&
      reviewPrompt.user.includes('"answer"') &&
      reviewPrompt.user.includes("taught in Pakistan") &&
      reviewPrompt.system.includes("chief examiner")
  );
  const shortReview = buildReviewPrompt(request, "short", [{ question: "Define current.", expectedAnswer: "Flow of charge." }]);
  check("jaiza prompt (zabani): expected answer, MCQ wali line nahi", shortReview.user.includes("Expected answer: Flow of charge.") && !shortReview.user.includes('"answer"'));
  const verdicts = parseReview(
    '{"review":[{"n":1,"ok":true,"answer":2},{"n":2,"ok":true,"answer":3},{"n":3,"ok":false,"reason":"garbled"},{"n":9,"ok":false},{"n":1,"ok":false}]}',
    draft
  );
  check(
    "jaiza: theek / jawab na mile to radd / be-maani radd / ghalat number nazar andaz",
    verdicts.length === 3 && verdicts[0].ok && !verdicts[1].ok && verdicts[1].reason.includes("option 3") && !verdicts[2].ok && verdicts[2].reason === "garbled",
    verdicts
  );
  let reviewThrew = false;
  try {
    parseReview("not json", draft);
  } catch {
    reviewThrew = true;
  }
  check("jaiza: kharab jawab → error (test phir bhi chalta hai)", reviewThrew);
  check(
    "jaiza ka khulasa (admin ke liye)",
    reviewSummary({ checked: 23, rejected: 2, replaced: 2, skipped: "", notes: [] }) === "AI jaiza: 23 sawal check, 2 radd, 2 badle" &&
      reviewSummary({ checked: 0, rejected: 0, replaced: 0, skipped: "waqt kam tha", notes: [] }).includes("nahi ho saka")
  );

  console.log("\n▶ Sawal groups mein (dheema AI bhi 60s ke andar)");
  check(
    "splitBatches: 15 → 4,4,4,3 · 8 → 4,4 · 3 → 3 · 0 → []",
    splitBatches(15).join() === "4,4,4,3" && splitBatches(8).join() === "4,4" && splitBatches(3).join() === "3" && splitBatches(0).length === 0
  );
  let batchesOk = true;
  for (let count = 1; count <= 30; count += 1) {
    const parts = splitBatches(count);
    if (parts.reduce((a, b) => a + b, 0) !== count || parts.some((p) => p < 1 || p > QUESTION_BATCH_SIZE)) batchesOk = false;
  }
  check("splitBatches 1–30: jor sahi, har group ≤ " + QUESTION_BATCH_SIZE, batchesOk);
  const groupPrompt = buildQuestionPrompt(request, "mcq", { index: 1, total: 4, count: 4 });
  check(
    "group prompt: apni tadaad + syllabus ka alag hissa",
    groupPrompt.user.includes("exactly 4 multiple-choice") && groupPrompt.user.includes("group 2 of 4") && groupPrompt.user.includes("ONLY from part 2")
  );
  check("akela group → hissa wali line nahi", !buildQuestionPrompt(request, "short", { index: 0, total: 1, count: 3 }).user.includes("group 1 of 1"));
  const merged = mergeUniqueQuestions(
    [
      [{ question: "What is Ohm law?" }, { question: "Define current." }],
      [{ question: "what is ohm\u2019s law" }, { question: "What is Ohm law ?" }, { question: "Define voltage." }],
    ],
    10
  );
  check("groups milao: dohraya (huroof / nishan farq) hata", merged.length === 4 && merged.map((m) => m.question).includes("Define voltage."), merged);
  check("groups milao: limit", mergeUniqueQuestions([[{ question: "a" }, { question: "b" }, { question: "c" }]], 2).length === 2);

  console.log("\n▶ Zabanen (ur / en / ar)");
  const enShape = shape(DICTS.en);
  for (const locale of LOCALES) {
    const other = shape(DICTS[locale]);
    const missing = enShape.filter((key) => !other.includes(key));
    const extra = other.filter((key) => !enShape.includes(key));
    check(`${locale}: dictionary ka dhancha English jaisa`, missing.length === 0 && extra.length === 0, { missing, extra });
    check(`${locale}: koi khali text nahi`, emptyStrings(DICTS[locale]).length === 0, emptyStrings(DICTS[locale]));
  }
  const brand = (locale: (typeof LOCALES)[number]) => JSON.stringify(DICTS[locale]);
  check(
    "student ke texts mein 'AI Test' / 'AI ٹیسٹ' nahi",
    LOCALES.every((locale) => !/\bAI\s*(test|ٹیسٹ|اختبار)/i.test(brand(locale))),
  );
  check("parseLocale: ghalat → ur", parseLocale("fr") === "ur" && parseLocale("ar") === "ar" && parseLocale(undefined) === "ur");
  check("test zaban → AI ki zaban", TEST_LANGUAGE_TO_QUESTION.ur === "urdu" && TEST_LANGUAGE_TO_QUESTION.en === "english" && TEST_LANGUAGE_TO_QUESTION.ar === "arabic");
  const dateEn = formatDate("2026-12-20T20:00:00Z", "en");
  check("tareekh Pakistan ke waqt mein (en)", dateEn === "21 December 2026", dateEn);
  check("tareekh ar / ur mein latin hindse", /2026/.test(formatDate("2026-12-20T05:00:00Z", "ar")) && /2026/.test(formatDate("2026-12-20T05:00:00Z", "ur")));

  console.log("\n▶ Zaban URL mein + SEO");
  check("localePrefix: ur khali, en / ar apna", localePrefix("ur") === "" && localePrefix("en") === "/en" && localePrefix("ar") === "/ar");
  const split = (path: string) => { const r = splitLocalePath(path); return `${r.locale}|${r.path}`; };
  check(
    "splitLocalePath",
    split("/en") === "en|/" && split("/ar/verify/KQ-1") === "ar|/verify/KQ-1" && split("/ur/") === "ur|/" && split("/english") === "null|/english" && split("/") === "null|/" && split("/verify") === "null|/verify"
  );
  check(
    "localizedPath",
    localizedPath("", "ur", "/") === "/" && localizedPath("", "en", "/") === "/en" && localizedPath("", "ar", "/verify") === "/ar/verify" && localizedPath("/kabiliq", "ur", "/") === "/kabiliq" && localizedPath("/kabiliq", "en", "/register") === "/kabiliq/en/register"
  );
  check(
    "portalInnerPath: base / zaban / andar ka raasta hata kar",
    portalInnerPath("/kabiliq/ar/verify/KQ-1", "/kabiliq") === "/verify/KQ-1" && portalInnerPath("/en", "") === "/" && portalInnerPath("/ai-test/verify", "") === "/verify" && portalInnerPath("/kabiliq", "/kabiliq") === "/" && portalInnerPath("/test", "") === "/test"
  );
  const seoCtx = { origin: "https://www.kabiliq.com", rawBase: "" };
  const alternates = languageAlternates(seoCtx, "/verify");
  check("canonical URL (home / zaban)", absoluteUrl(seoCtx, "ur", "/") === "https://www.kabiliq.com/" && absoluteUrl(seoCtx, "en", "/") === "https://www.kabiliq.com/en");
  check(
    "hreflang: ur / en / ar + x-default (Urdu)",
    alternates.ur === "https://www.kabiliq.com/verify" && alternates.en === "https://www.kabiliq.com/en/verify" && alternates.ar === "https://www.kabiliq.com/ar/verify" && alternates["x-default"] === alternates.ur
  );
  check("JSON-LD mein '<' escape", !jsonLd({ a: "</script><b>" }).includes("<"));
  for (const locale of LOCALES) {
    const seoText = DICTS[locale].seo;
    check(`${locale}: title ≤ 65, description 70–200 huroof`, seoText.homeTitle.length <= 65 && seoText.homeDescription.length >= 70 && seoText.homeDescription.length <= 200, [seoText.homeTitle.length, seoText.homeDescription.length]);
  }

  console.log("\n▶ Admin ka mawaad teen zabanon mein");
  const stored = { en: { text: " Hello ", junk: 5 }, ar: { text: "" }, fr: { text: "x" }, ur: "bad" };
  check("readI18n: sirf ur/en/ar, sirf string, khali hata", JSON.stringify(readI18n(stored)) === JSON.stringify({ en: { text: "Hello" } }));
  const mergedI18n = mergeI18n({ en: { text: "Old" }, ar: { text: "قديم" } }, { en: { text: "" }, ar: { text: "جديد" } }, ["text"]);
  check("mergeI18n: khali = hatao, naya = badlo", JSON.stringify(mergedI18n) === JSON.stringify({ ar: { text: "جديد" } }), mergedI18n);
  check("mergeI18n: undefined field wesa hi", mergeI18n({ en: { text: "Keep" } }, { en: {} }, ["text"]).en?.text === "Keep");
  const defaults = { ur: "اردو ڈیفالٹ", en: "English default", ar: "افتراضي" };
  check("pickText: tarjuma pehle", pickText("اصل", { en: { text: "Translated" } }, "en", "text", defaults) === "Translated");
  check("pickText: Urdu par asal", pickText("اصل", { en: { text: "T" } }, "ur", "text", defaults) === "اصل");
  check("pickText: asal = default → us zaban ka default", pickText("اردو ڈیفالٹ", {}, "ar", "text", defaults) === "افتراضي");
  check("pickText: asal khali → default", pickText("", {}, "en", "text", defaults) === "English default" && pickText("", {}, "ur", "text", defaults) === "اردو ڈیفالٹ");
  check("pickText: admin ka apna text (tarjuma nahi) → wahi", pickText("Admin ka text", {}, "en", "text", defaults) === "Admin ka text");
  check("pickName", pickName("Civil Technology", { ur: { name: "سول ٹیکنالوجی" } }, "ur") === "سول ٹیکنالوجی" && pickName("Civil", {}, "ar") === "Civil");
  const settingsRow = {
    id: "default", testDomain: "", portalTitle: "", feeAmount: 1000, bankName: "", accountTitle: "", accountNumber: "", iban: "",
    bankNote: "", paymentWarning: "", testWarning: "", dataDisclaimer: "", resetEmail: "", waitHours: 48, attemptsPerFee: 2,
    questionLanguage: "urdu", aiExtraNote: "", i18n: { en: { portalTitle: "Prove Your Skills." } }, updatedAt: new Date(),
  } as unknown as AiTestSettings;
  const resolvedSettings = resolveAiTestSettings(settingsRow);
  check("settings: en headline = tarjuma", localizedSettingsTexts(resolvedSettings, "en").portalTitle === "Prove Your Skills.");
  check("settings: ar headline khali → Arabic default", localizedSettingsTexts(resolvedSettings, "ar").portalTitle === DEFAULT_TEXTS.portalTitle.ar);
  check("settings: ur warning khali → Urdu default", localizedSettingsTexts(resolvedSettings, "ur").paymentWarning === DEFAULT_TEXTS.paymentWarning.ur);
  const level3 = resolveLevel(null, 3);
  check("level ka naam en / ar (default)", levelText(level3, "en").name.includes("Level 3") && /المستوى 3/.test(levelText(level3, "ar").name));
  const renamed = resolveLevel({ ...DEFAULT_LEVELS[2], name: "میرا لیول", i18n: {} }, 3);
  check("admin ne Urdu naam badla → en mein wahi (purana tarjuma nahi)", levelText(renamed, "en").name === "میرا لیول");
  check("publicLevels en mein", publicLevels([level3], "en")[0].name.includes("Level 3"));

  console.log("\n▶ Naam (certificate)");
  check("cleanName: spaces / control", cleanName("  Muhammad \n  Ali  ") === "Muhammad Ali");
  check("Latin naam theek", ["Muhammad Ali", "M. Ali Khan", "O'Neil", "Abdul-Rehman"].every(isLatinName));
  check("Latin naam ghalat", !isLatinName("محمد علی") && !isLatinName("A") && !isLatinName("Ali123") && !isLatinName("") && !isLatinName("-Ali"));
  check("Urdu / Arabic naam theek (khali bhi)", isNativeName("محمد علی") && isNativeName("عبد الله") && isNativeName(""));
  check("Urdu naam mein English ghalat", !isNativeName("Ali علی") && !isNativeName("..."));

  console.log("\n▶ Certificate number");
  const codes = new Set(Array.from({ length: 2000 }, () => generateCertificateCode()));
  const sample = [...codes][0];
  check("shakl KQ-XXXX-XXXX-XXXX", /^KQ-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(sample), sample);
  check("sirf Crockford huroof (I L O U nahi)", [...codes].every((code) => code.slice(3).replace(/-/g, "").split("").every((c) => CERT_ALPHABET.includes(c))));
  check("2000 number, sab alag", codes.size === 2000);
  check("normalize: chhote huroof / spaces / KQ ke baghair", normalizeCertificateCode(" kq 7f3k-9m2p 4xqa ") === "KQ-7F3K-9M2P-4XQA" && normalizeCertificateCode("7F3K9M2P4XQA") === "KQ-7F3K-9M2P-4XQA");
  check("normalize: O→0, I/L→1", normalizeCertificateCode("KQ-OOOO-IIII-LLLL") === "KQ-0000-1111-1111");
  check("normalize: ghalat → null", normalizeCertificateCode("KQ-123") === null && normalizeCertificateCode("KQ-UUUU-UUUU-UUUU") === null && normalizeCertificateCode("") === null);
  const certRow = {
    id: "c1", code: "KQ-7F3K-9M2P-4XQA", studentId: "s1", attemptId: "a1", holderName: "Ali Khan", fatherName: "Ahmed Khan",
    holderNameNative: "علی خان", fatherNameNative: "", diplomaTypeName: "DAE", technologyName: "Civil", level: 3,
    i18n: { ar: { diploma: "دبلوم", technology: "مدني", level: "المستوى 3" } },
    issuedAt: new Date("2026-12-20T10:00:00Z"), status: "valid", revokedAt: null, revokeReason: "private reason",
    createdAt: new Date(), updatedAt: new Date(),
  } as unknown as AiTestCertificate;
  const certView = certificateView(certRow, "https://kabiliq.com");
  check("verify link", certView.verifyUrl === "https://kabiliq.com/verify/KQ-7F3K-9M2P-4XQA");
  check("texts: ar tarjuma, en asal (snapshot)", certView.texts.ar.technology === "مدني" && certView.texts.en.technology === "Civil" && certView.texts.en.level === "Level 3");
  check("public view mein revoke wajah / ids nahi", !JSON.stringify(certView).includes("private reason") && !("studentId" in certView));
  check("revoked status", certificateView({ ...certRow, status: "revoked" }, "x").status === "revoked");

  console.log("\n▶ PDF");
  check("pdfString: ASCII → (..) escape", pdfString("A (b) \\") === "(A \\(b\\) \\\\)");
  check("pdfString: Urdu → UTF-16BE hex", pdfString("علی").startsWith("<FEFF"));
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
  const pdf = buildImagePdf(
    [
      { jpeg: fakeJpeg, pixelWidth: 10, pixelHeight: 7, links: [{ rect: [1, 2, 3, 4], url: "https://kabiliq.com/verify/KQ-1" }] },
      { jpeg: fakeJpeg, pixelWidth: 10, pixelHeight: 7 },
    ],
    { info: { Title: "Kabiliq Certificate", Author: "علی" }, date: new Date("2026-12-20T00:00:00Z") }
  );
  const pdfText = Buffer.from(pdf).toString("latin1");
  const xrefAt = Number(/startxref\n(\d+)/.exec(pdfText)?.[1]);
  check("PDF shuru / aakhir", pdfText.startsWith("%PDF-1.4") && pdfText.trimEnd().endsWith("%%EOF"));
  check("startxref sahi jagah", pdfText.slice(xrefAt, xrefAt + 4) === "xref");
  const xrefRows = pdfText.slice(xrefAt).split("\n").slice(3).filter((line) => / 00000 n $/.test(line));
  const offsetsOk = xrefRows.every((line, index) => pdfText.slice(Number(line.slice(0, 10)), Number(line.slice(0, 10)) + String(index + 1).length + 6) === `${index + 1} 0 obj`);
  check("xref: har object (10) ka offset sahi", xrefRows.length === 10 && offsetsOk, { rows: xrefRows.length, offsetsOk });
  check("2 page + QR link", /\/Count 2/.test(pdfText) && pdfText.includes("/URI (https://kabiliq.com/verify/KQ-1)"));

  console.log("\n▶ Domain");
  check("https://Test.Example.com/x → test.example.com", normalizeTestDomain("https://Test.Example.com/x") === "test.example.com");
  check("port hata", normalizeTestDomain("test.example.com:443") === "test.example.com");
  check("ghalat → khali", normalizeTestDomain("not a domain") === "" && normalizeTestDomain("localhost") === "");

  console.log("\n▶ Middleware (test domain)");
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ testDomain: "test.example.com" }), {
      headers: { "content-type": "application/json" },
    })) as typeof fetch;
  const { middleware } = await import("../src/middleware");
  const event = { waitUntil: () => undefined } as unknown as Parameters<typeof middleware>[1];
  const call = (url: string, cookie = "") =>
    middleware(
      new NextRequest(url, { headers: { host: new URL(url).host, accept: "text/html", ...(cookie ? { cookie } : {}) } }),
      event
    );

  const root = await call("https://test.example.com/");
  check("test domain / → /ai-test (rewrite)", (root.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test"));
  const register = await call("https://test.example.com/register?x=1");
  check(
    "test domain /register → /ai-test/register",
    (register.headers.get("x-middleware-rewrite") || "").includes("/ai-test/register")
  );
  check("portal jawab par x-ai-test-portal nishan", root.headers.get("x-ai-test-portal") === "1");
  // Vercel bina-www ko www par bhejta hai (kabiliq.com → www.kabiliq.com): dono par portal.
  const www = await call("https://www.test.example.com/");
  check(
    "www.test.example.com / → /ai-test (settings mein bina www)",
    (www.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test") && www.headers.get("x-ai-test-portal") === "1"
  );
  const wwwRegister = await call("https://www.test.example.com/register");
  check("www.../register → /ai-test/register", (wwwRegister.headers.get("x-middleware-rewrite") || "").includes("/ai-test/register"));
  const otherSub = await call("https://shop.test.example.com/");
  check("doosra subdomain (shop.) → portal nahi", !otherSub.headers.get("x-middleware-rewrite"));
  const api = await call("https://test.example.com/api/ai-test/me");
  check("test domain /api → rewrite nahi", !api.headers.get("x-middleware-rewrite"));
  const mainPortal = await call("https://www.alfarooq.example/ai-test/login");
  check(
    "main domain /ai-test/login → test domain redirect",
    mainPortal.status === 307 && mainPortal.headers.get("location") === "https://test.example.com/login"
  );
  const mainKabiliq = await call("https://www.alfarooq.example/kabiliq/verify/KQ-7F3K-9M2P-4XQA");
  check(
    "main domain /kabiliq/verify/.. → test domain /verify/..",
    mainKabiliq.status === 307 && mainKabiliq.headers.get("location") === "https://test.example.com/verify/KQ-7F3K-9M2P-4XQA"
  );
  const prefixed = await call("https://test.example.com/kabiliq/register");
  check("test domain /kabiliq/register → /register (308)", prefixed.status === 308 && new URL(prefixed.headers.get("location") || "x:/").pathname === "/register");
  const oldPrefixed = await call("https://test.example.com/ai-test/login");
  check("test domain /ai-test/login → /login (308)", oldPrefixed.status === 308 && new URL(oldPrefixed.headers.get("location") || "x:/").pathname === "/login");
  check("test domain home index ho sakta hai", !root.headers.get("x-robots-tag"));
  check("test domain /register noindex", (register.headers.get("x-robots-tag") || "").includes("noindex"));
  const verifyForm = await call("https://test.example.com/verify");
  const verifyResult = await call("https://test.example.com/verify/KQ-7F3K-9M2P-4XQA");
  check("verify form index, verify natija noindex", !verifyForm.headers.get("x-robots-tag") && (verifyResult.headers.get("x-robots-tag") || "").includes("noindex"));
  check("test domain par andar ka base 'root'", root.headers.get("x-middleware-request-x-ai-test-base") === "root");
  // Zaban URL mein: /en, /ar (Urdu bina prefix).
  const enHome = await call("https://test.example.com/en");
  check(
    "/en → andar /ai-test, zaban en, cookie kq_lang=en, index ho sakta",
    (enHome.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test") &&
      enHome.headers.get("x-middleware-request-x-kq-lang") === "en" &&
      (enHome.headers.get("set-cookie") || "").includes("kq_lang=en") &&
      !enHome.headers.get("x-robots-tag")
  );
  check("/ (Urdu) → zaban ur, cookie nahi", root.headers.get("x-middleware-request-x-kq-lang") === "ur" && !root.headers.get("set-cookie"));
  const arVerify = await call("https://test.example.com/ar/verify");
  check(
    "/ar/verify → /ai-test/verify, zaban ar, index",
    (arVerify.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test/verify") &&
      arVerify.headers.get("x-middleware-request-x-kq-lang") === "ar" &&
      !arVerify.headers.get("x-robots-tag")
  );
  const enRegister = await call("https://test.example.com/en/register");
  check("/en/register noindex", (enRegister.headers.get("x-robots-tag") || "").includes("noindex"));
  const urPrefixed = await call("https://test.example.com/ur/verify?x=1");
  check("/ur/verify → /verify (308)", urPrefixed.status === 308 && (urPrefixed.headers.get("location") || "").endsWith("/verify?x=1"));
  const cookieEn = await call("https://test.example.com/verify/KQ-7F3K-9M2P-4XQA", "kq_lang=en");
  check(
    "cookie en + bina prefix → /en/... (307)",
    cookieEn.status === 307 && new URL(cookieEn.headers.get("location") || "x:/").pathname === "/en/verify/KQ-7F3K-9M2P-4XQA"
  );
  const cookieSame = await call("https://test.example.com/en", "kq_lang=en");
  check("cookie en + /en → redirect nahi, cookie dobara nahi", !cookieSame.headers.get("location") && !cookieSame.headers.get("set-cookie"));
  const cookieUr = await call("https://test.example.com/", "kq_lang=ur");
  check("cookie ur + / → redirect nahi", !cookieUr.headers.get("location"));
  const notLocale = await call("https://test.example.com/english");
  check("/english zaban nahi", (notLocale.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test/english"));
  const privacy = await call("https://test.example.com/privacy");
  check("/privacy index ho sakta", !privacy.headers.get("x-robots-tag") && (privacy.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test/privacy"));
  // SEO files: test domain ki apni robots.txt / sitemap.xml.
  const robots = await call("https://test.example.com/robots.txt");
  const sitemap = await call("https://www.test.example.com/sitemap.xml");
  check(
    "test domain /robots.txt + /sitemap.xml → portal ki files",
    (robots.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test/robots.txt") && (sitemap.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test/sitemap.xml")
  );
  const robotsCookie = await call("https://test.example.com/robots.txt", "kq_lang=en");
  check("robots.txt par zaban ka redirect nahi", !robotsCookie.headers.get("location"));
  const mainRobots = await call("https://www.alfarooq.example/robots.txt");
  check("main domain /robots.txt → apni (rewrite nahi)", !mainRobots.headers.get("x-middleware-rewrite"));
  const local = await call("http://localhost:3000/ai-test/login");
  check(
    "localhost /ai-test/login → /kabiliq/login (308, test domain nahi)",
    local.status === 308 && new URL(local.headers.get("location") || "x:/").pathname === "/kabiliq/login" && new URL(local.headers.get("location") || "x:/").host === "localhost:3000"
  );
  const localAr = await call("http://localhost:3000/kabiliq/ar/register");
  check(
    "localhost /kabiliq/ar/register → andar /ai-test/register, zaban ar, noindex",
    (localAr.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test/register") &&
      localAr.headers.get("x-middleware-request-x-kq-lang") === "ar" &&
      localAr.headers.get("x-middleware-request-x-ai-test-base") === "/kabiliq" &&
      (localAr.headers.get("x-robots-tag") || "").includes("noindex")
  );
  const localCookie = await call("http://localhost:3000/kabiliq/dashboard", "kq_lang=ar");
  check(
    "localhost /kabiliq/dashboard + cookie ar → /kabiliq/ar/dashboard",
    localCookie.status === 307 && new URL(localCookie.headers.get("location") || "x:/").pathname === "/kabiliq/ar/dashboard"
  );
  const localManifest = await call("http://localhost:3000/kabiliq/manifest.webmanifest", "kq_lang=en");
  check("/kabiliq/manifest.webmanifest → file (zaban ka redirect nahi)", (localManifest.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test/manifest.webmanifest"));
  const localKabiliq = await call("http://localhost:3000/kabiliq/register");
  check(
    "localhost /kabiliq/register → andar /ai-test/register, base /kabiliq",
    (localKabiliq.headers.get("x-middleware-rewrite") || "").includes("/ai-test/register") &&
      localKabiliq.headers.get("x-middleware-request-x-ai-test-base") === "/kabiliq"
  );
  const home = await call("https://www.alfarooq.example/");
  check("main domain home → koi tabdeeli nahi", !home.headers.get("x-middleware-rewrite") && !home.headers.get("location"));

  // Admin ne domain badla: 60s se purani yaad par pehli hi request naya domain le.
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ testDomain: "new-test.example.com" }), {
      headers: { "content-type": "application/json" },
    })) as typeof fetch;
  const realNow = Date.now;
  Date.now = () => realNow() + 61_000;
  const changed = await call("https://new-test.example.com/");
  Date.now = realNow;
  check(
    "domain badla → 60s baad pehli request par naya domain (main site nahi)",
    (changed.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test")
  );
  globalThis.fetch = (async () => {
    throw new Error("down");
  }) as typeof fetch;
  Date.now = () => realNow() + 200_000;
  const down = await call("https://new-test.example.com/register");
  Date.now = realNow;
  check(
    "host API band → purana domain hi chalta rahe",
    (down.headers.get("x-middleware-rewrite") || "").includes("/ai-test/register")
  );
  globalThis.fetch = realFetch;

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
