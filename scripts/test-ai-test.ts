/**
 * Kabiliq Test module (andar ka naam ai-test) — logic tests (DB / network ke baghair).
 * Chalayein: npm run test:ai-test
 */
import { NextRequest } from "next/server";
import { computeDashboardState, examChangeMode, scoreMcqs, type PaymentStateInput } from "../src/lib/ai-test/state";
import { outlineKey } from "../src/lib/ai-test/outline-key";
import { isCrossSiteWrite } from "../src/lib/csrf";
import { SAFE_SLIP_MIMES, recordingMime, sniffSlip } from "../src/lib/file-sniff";
import { clearAttempts, rateLimitWait, recordAttempt, releaseAttempt } from "../src/lib/rate-limit";
import { validateOutline, type OutlineFile } from "../src/lib/ai-test/outline-shape";
import { createTopicDealer, getOutline, outlineCount, outlineTopicsForLevel, outlineView, technologyOutlineKey } from "../src/lib/ai-test/outlines";
import { applyTranslation, buildTranslatePrompt, missingChunks, numbersIn, paperHasLanguage, parseTranslation, withTranslation } from "../src/lib/ai-test/question-translate";
import { computeDiscount, discountCodeProblem, normalizeDiscountCode } from "../src/lib/ai-test/discount";
import {
  MAX_AVOID_QUESTIONS,
  OTHER_AVOID_QUESTIONS,
  QUESTION_BATCH_SIZE,
  buildAvoidList,
  buildQuestionPrompt,
  buildReviewPrompt,
  extractJsonObject,
  mapSubsetVerdicts,
  parseReview,
  reviewSummary,
  mergeUniqueQuestions,
  parseGeneratedQuestions,
  shuffleMcq,
  splitBatches,
} from "../src/lib/ai-test/questions";
import { DEFAULT_LEVELS, LEVEL_MCQ_MAX, levelText, parseLevel, publicLevels, resolveLevel } from "../src/lib/ai-test/levels";
import { isPublicDomainName, localizedSettingsTexts, normalizeTestDomain, resolveAiTestSettings } from "../src/lib/ai-test/settings";
import { DICTS, LOCALES, formatDate, parseLocale } from "../src/lib/ai-test/i18n";
import {
  TECHNOLOGY_I18N_FIELDS,
  hasArabicScript,
  mergeI18n,
  pickGroup,
  pickName,
  pickText,
  readI18n,
  readProgramField,
  splitLevelName,
  withProgramField,
} from "../src/lib/ai-test/content";
import { analyticsPageFields, analyticsPagePath, analyticsReferrer } from "../src/lib/ai-test/analytics";
import { buildFinderIndex, countFinder, normalizeSearch, searchFinder, type FinderTrade } from "../src/lib/ai-test/search";
import { programIcon } from "../src/components/ai-test/portal/program-icons";
import { guillocheSvg, guillocheUrl } from "../src/components/ai-test/portal/guilloche-paths";
import { GUILLOCHE_URL } from "../src/components/ai-test/portal/guilloche-url";
import { readFileSync } from "node:fs";
import { CATALOG, GROUPS, catalogTotals, normalizeName } from "./kabiliq-catalog/data";
import { cleanName, isLatinName, isNativeName } from "../src/lib/ai-test/names";
import {
  CERT_ALPHABET,
  generateCertificateCode,
  normalizeCertificateCode,
} from "../src/lib/ai-test/certificate-code";
import { certificateView } from "../src/lib/ai-test/certificates";
import { buildImagePdf, pdfString } from "../src/lib/ai-test/pdf";
import { DEFAULT_TEXTS, TEST_LANGUAGE_TO_QUESTION } from "../src/lib/ai-test/texts";
import {
  PORTAL_INDEXABLE_PATHS,
  autoPath,
  isPortalIndexablePath,
  localeForCountry,
  localeFromAcceptLanguage,
  localeFromReferer,
  localePrefix,
  localizedPath,
  pickAutoLocale,
  outlinePath,
  portalInnerPath,
  splitLocalePath,
} from "../src/lib/ai-test/locale-path";
import { absoluteUrl, breadcrumbLd, jsonLd, languageAlternates } from "../src/lib/ai-test/seo";
import { createTestHostResolver } from "../src/lib/ai-test/test-host";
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
    { name: " ", difficulty: "", shortCount: 0, mcqCount: 99, isActive: false, i18n: { en: { name: "Kept", studentNote: "purani wazahat" } } },
    4
  );
  check(
    "khali naam / hidayat → default, tadaad hadd mein",
    custom.name === DEFAULT_LEVELS[3].name &&
      custom.difficulty === DEFAULT_LEVELS[3].difficulty &&
      custom.shortCount === DEFAULT_LEVELS[3].shortCount &&
      custom.mcqCount === LEVEL_MCQ_MAX
  );
  check("level ki wazahati line (studentNote) ab kahin nahi", !JSON.stringify([custom, DEFAULT_LEVELS]).includes("studentNote"));
  check("row na ho → default", resolveLevel(null, 2).mcqCount === DEFAULT_LEVELS[1].mcqCount);
  const shown = publicLevels([custom, resolveLevel(null, 1)], "ur");
  check(
    "student ko sirf chalu level: naam + tadaad (AI hidayat / wazahat ke baghair)",
    shown.length === 1 && shown[0].level === 1 && Object.keys(shown[0]).sort().join() === "level,mcqCount,name,shortCount"
  );
  const split = (name: string) => {
    const part = splitLevelName(name);
    return `${part.tag}|${part.label}`;
  };
  check(
    "splitLevelName: 'لیول 3 — درمیانہ' → lafz alag; dash na ho to poora naam",
    split("لیول 3 — درمیانہ") === "لیول 3|درمیانہ" && split("Level 5 — Expert") === "Level 5|Expert" && split("Level 2 - Easy") === "Level 2|Easy" && split("Expert") === "|Expert"
  );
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
    focusFirst.includes("extra weight to: using basic terms correctly in a real situation") && !focusLast.includes("extra weight to: using basic terms correctly")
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

  // Tokens ki bachat: "ye na dohrao" list chhoti + prompt ki tarteeb cache ke liye + doosre round mein sirf badle sawal.
  const ownOld = Array.from({ length: 12 }, (_, index) => `Own question ${index}?`);
  const othersOld = ["Own question 3?", ...Array.from({ length: 60 }, (_, index) => `Other question ${index}?`)];
  const scoped = buildAvoidList(ownOld, othersOld);
  check(
    `avoid list: apne sawal pehle (sab), doosron ke hadd ${OTHER_AVOID_QUESTIONS}, dohraye nahi; jaiza ko sirf apne`,
    scoped.avoidQuestions.length === 12 + OTHER_AVOID_QUESTIONS &&
      scoped.avoidQuestions[0] === "Own question 0?" &&
      scoped.avoidQuestions[12] === "Other question 0?" &&
      scoped.avoidQuestions.filter((question) => question === "Own question 3?").length === 1 &&
      scoped.ownQuestions.length === 12
  );
  const manyOwn = buildAvoidList(Array.from({ length: 120 }, (_, index) => `Mine ${index}?`), ["Theirs?"]);
  check(
    `avoid list: apne hi ${MAX_AVOID_QUESTIONS} se zyada → doosron ke liye jagah nahi, kul hadd ${MAX_AVOID_QUESTIONS}`,
    manyOwn.avoidQuestions.length === MAX_AVOID_QUESTIONS && !manyOwn.avoidQuestions.includes("Theirs?")
  );
  const ordered = buildQuestionPrompt(
    { ...request, avoidQuestions: ["Earlier one?"] },
    "mcq",
    { index: 0, total: 1, count: 2, inPaper: ["Already in paper?"] }
  ).user;
  const at = (text: string) => ordered.indexOf(text);
  check(
    "prompt ki tarteeb (cache): qaide → zaban → JSON → technology → pichle sawal → tadaad / isi paper ke sawal → variation code",
    at("Rules (every question") === 0 &&
      at("Rules (every question") < at("Write every question and option in clear, simple English") &&
      at("JSON shape:") < at("Technology: Electrical") &&
      at("Technology: Electrical") < at("- Earlier one?") &&
      at("- Earlier one?") < at("exactly 2 multiple-choice") &&
      at("exactly 2 multiple-choice") < at("- Already in paper?") &&
      at("- Already in paper?") < at("Variation code:") &&
      ordered.trimEnd().endsWith("Do not repeat any earlier question listed above.")
  );
  const groupA = buildQuestionPrompt({ ...request, avoidQuestions: ["Earlier one?"] }, "mcq", { index: 0, total: 2, count: 2 }).user;
  const groupB = buildQuestionPrompt({ ...request, avoidQuestions: ["Earlier one?"] }, "mcq", { index: 1, total: 2, count: 2 }).user;
  const sharedPrefix = groupA.slice(0, groupA.indexOf("Create exactly"));
  check("ek paper ki calls: pichle sawal tak ka hissa bilkul ek jaisa (cache)", sharedPrefix.includes("- Earlier one?") && groupB.startsWith(sharedPrefix));
  const ownOnlyReview = buildReviewPrompt(
    { ...request, avoidQuestions: ["Someone else's?", "Mine before?"], ownQuestions: ["Mine before?"] },
    "mcq",
    [draft[1]],
    ["Unit of resistance?"]
  ).user;
  check(
    "jaiza: sirf apne pichle sawal + paper ke baqi sawal (sirf dohrao ke liye); draft aakhir mein",
    ownOnlyReview.includes("- Mine before?") &&
      !ownOnlyReview.includes("Someone else's?") &&
      ownOnlyReview.includes("Other questions of this paper") &&
      ownOnlyReview.indexOf("- Unit of resistance?") < ownOnlyReview.indexOf("Draft:") &&
      ownOnlyReview.indexOf("JSON shape:") < ownOnlyReview.indexOf("Technology: Electrical") &&
      ownOnlyReview.includes("1. Unit of current?") &&
      !ownOnlyReview.includes("2. ")
  );
  const subsetVerdicts = mapSubsetVerdicts(
    parseReview('{"review":[{"n":1,"ok":true,"answer":1},{"n":2,"ok":false,"reason":"wrong"}]}', [draft[1], draft[2]]),
    [4, 9]
  );
  check(
    "doosra round: sirf badle sawal parakhe — faisla paper ki asal jagah par",
    subsetVerdicts.length === 2 && subsetVerdicts[0].index === 4 && subsetVerdicts[0].ok && subsetVerdicts[1].index === 9 && !subsetVerdicts[1].ok,
    subsetVerdicts
  );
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
  check("localePrefix: teeno zabanon ka apna prefix", localePrefix("ur") === "/ur" && localePrefix("en") === "/en" && localePrefix("ar") === "/ar");
  const splitPath = (path: string) => { const r = splitLocalePath(path); return `${r.locale}|${r.path}`; };
  check(
    "splitLocalePath",
    splitPath("/en") === "en|/" && splitPath("/ar/verify/KQ-1") === "ar|/verify/KQ-1" && splitPath("/ur/") === "ur|/" && splitPath("/english") === "null|/english" && splitPath("/") === "null|/" && splitPath("/verify") === "null|/verify"
  );
  check(
    "localizedPath: Urdu ka bhi apna prefix",
    localizedPath("", "ur", "/") === "/ur" && localizedPath("", "en", "/") === "/en" && localizedPath("", "ar", "/verify") === "/ar/verify" && localizedPath("/kabiliq", "ur", "/") === "/kabiliq/ur" && localizedPath("/kabiliq", "en", "/register") === "/kabiliq/en/register"
  );
  check("autoPath: bina zaban ka raasta", autoPath("", "/") === "/" && autoPath("", "/verify") === "/verify" && autoPath("/kabiliq", "/") === "/kabiliq" && autoPath("/kabiliq", "/faq") === "/kabiliq/faq");
  check(
    "portalInnerPath: base / zaban / andar ka raasta hata kar",
    portalInnerPath("/kabiliq/ar/verify/KQ-1", "/kabiliq") === "/verify/KQ-1" && portalInnerPath("/en", "") === "/" && portalInnerPath("/ur/faq", "") === "/faq" && portalInnerPath("/ai-test/verify", "") === "/verify" && portalInnerPath("/kabiliq", "/kabiliq") === "/" && portalInnerPath("/ur/test", "") === "/test"
  );
  const seoCtx = { origin: "https://www.kabiliq.com", rawBase: "" };
  const alternates = languageAlternates(seoCtx, "/verify");
  check("canonical URL (home / zaban)", absoluteUrl(seoCtx, "ur", "/") === "https://www.kabiliq.com/ur" && absoluteUrl(seoCtx, "en", "/") === "https://www.kabiliq.com/en");
  check(
    "hreflang: ur / en / ar apne address + x-default = bina zaban ka (auto) address",
    alternates.ur === "https://www.kabiliq.com/ur/verify" && alternates.en === "https://www.kabiliq.com/en/verify" && alternates.ar === "https://www.kabiliq.com/ar/verify" && alternates["x-default"] === "https://www.kabiliq.com/verify" && languageAlternates(seoCtx, "/")["x-default"] === "https://www.kabiliq.com/"
  );
  check("JSON-LD mein '<' escape", !jsonLd({ a: "</script><b>" }).includes("<"));
  const crumbs = breadcrumbLd(seoCtx, "ar", [{ name: "الرئيسية", path: "/" }, { name: "البرامج", path: "/programs" }]);
  check("breadcrumb JSON-LD", crumbs.itemListElement.length === 2 && crumbs.itemListElement[1].item === "https://www.kabiliq.com/ar/programs" && crumbs.itemListElement[1].position === 2);
  check(
    "index hone wale pages: home, programs, outline, certificate, guidelines, faq, verify, privacy (+ har outline page)",
    PORTAL_INDEXABLE_PATHS.length === 8 &&
      isPortalIndexablePath("/outline") &&
      isPortalIndexablePath(outlinePath("civil-technology")) &&
      !isPortalIndexablePath("/outline/Civil Tech") &&
      !isPortalIndexablePath("/outline/a/b") && isPortalIndexablePath("/") && isPortalIndexablePath("/programs") && isPortalIndexablePath("/faq") && !isPortalIndexablePath("/register") && !isPortalIndexablePath("/verify/KQ-1") && !isPortalIndexablePath("/dashboard")
  );
  for (const locale of LOCALES) {
    const seoText = DICTS[locale].seo;
    // "%s · Kabiliq" wale titles ke saath 10 huroof aur judte hain.
    const titles = [seoText.homeTitle, seoText.verifyTitle, seoText.certificateTitle, seoText.faqTitle, `${seoText.programsTitle} · Kabiliq`, `${seoText.guidelinesTitle} · Kabiliq`];
    const descriptions = [seoText.homeDescription, seoText.verifyDescription, seoText.programsDescription, seoText.certificateDescription, seoText.guidelinesDescription, seoText.faqDescription, seoText.privacyDescription];
    check(`${locale}: har title ≤ 65 huroof`, titles.every((title) => title.length <= 65), titles.map((title) => title.length));
    check(`${locale}: har description 70–200 huroof`, descriptions.every((text) => text.length >= 70 && text.length <= 200), descriptions.map((text) => text.length));
  }

  console.log("\n▶ Mulk ke hisaab se zaban");
  check("Pakistan → Urdu", localeForCountry("PK") === "ur" && localeForCountry("pk") === "ur");
  check("Arab mumalik → Arabic", ["SA", "AE", "QA", "KW", "BH", "OM", "EG", "JO", "IQ", "MA", "DZ", "TN", "LY", "SD", "YE", "LB", "SY", "PS"].every((code) => localeForCountry(code) === "ar"));
  check("baqi dunya → English", ["US", "GB", "IN", "CN", "TR", "IR", "AF", "DE", "MY", "BD"].every((code) => localeForCountry(code) === "en"));
  check("mulk maloom nahi → null", localeForCountry("") === null && localeForCountry(null) === null && localeForCountry("Pakistan") === null);
  check(
    "browser ki zaban (Accept-Language): q ke hisaab se pehli mili",
    localeFromAcceptLanguage("ar-SA,ar;q=0.9,en;q=0.8") === "ar" && localeFromAcceptLanguage("en-US,en;q=0.9,ur;q=0.8") === "en" && localeFromAcceptLanguage("fr-FR, ur;q=0.5") === "ur" && localeFromAcceptLanguage("en;q=0, ar") === "ar" && localeFromAcceptLanguage("*") === null && localeFromAcceptLanguage("") === null
  );
  check("auto zaban: khud chuni hui (cookie) sab se pehle", pickAutoLocale({ cookie: "en", country: "PK", acceptLanguage: "ar" }) === "en");
  check("auto zaban: phir mulk", pickAutoLocale({ cookie: "xx", country: "SA", acceptLanguage: "en" }) === "ar" && pickAutoLocale({ country: "US", acceptLanguage: "ur" }) === "en");
  check("auto zaban: mulk na ho → browser → Urdu", pickAutoLocale({ acceptLanguage: "ar-EG" }) === "ar" && pickAutoLocale({}) === "ur");
  check(
    "API ki zaban page ke address se (Referer)",
    localeFromReferer("https://www.kabiliq.com/ar/register") === "ar" && localeFromReferer("http://localhost:3917/kabiliq/en/dashboard?x=1") === "en" && localeFromReferer("https://www.kabiliq.com/ur") === "ur" && localeFromReferer("https://www.kabiliq.com/english") === null && localeFromReferer("bad") === null && localeFromReferer(null) === null
  );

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
  check("diploma ka shoba: default technical", readProgramField({}) === "technical" && readProgramField(null) === "technical" && readProgramField({ field: "x" }) === "technical" && readProgramField({ field: "medical" }) === "medical");
  const medicalI18n = withProgramField({ en: { name: "Nursing" } }, "medical");
  check("shoba medical → i18n mein field, naam wahi", JSON.stringify(medicalI18n) === JSON.stringify({ en: { name: "Nursing" }, field: "medical" }) && pickName("x", medicalI18n, "en") === "Nursing");
  check("shoba technical → field hat jata hai", JSON.stringify(withProgramField(medicalI18n, "technical")) === JSON.stringify({ en: { name: "Nursing" } }));
  check(
    "naam ka tarjuma badlein to shoba wahi (API ka tareeqa)",
    JSON.stringify(withProgramField(mergeI18n(medicalI18n, { en: { name: "Nursing Care" } }, ["name"]), readProgramField(medicalI18n))) === JSON.stringify({ en: { name: "Nursing Care" }, field: "medical" })
  );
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
  const medicalCert = certificateView({ ...certRow, i18n: { ar: { diploma: "تمريض" }, field: "medical" } } as unknown as AiTestCertificate, "x");
  check("technical diploma ka certificate: 'license nahi' wali line nahi", certView.medical === false);
  check("medical diploma ka certificate: line aati hai, naam wahi", medicalCert.medical === true && medicalCert.texts.ar.diploma === "تمريض" && medicalCert.texts.en.diploma === "DAE");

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
  // country: Vercel ka "x-vercel-ip-country" header; language: browser ka Accept-Language.
  const call = (url: string, cookie = "", country = "", language = "") =>
    middleware(
      new NextRequest(url, {
        headers: {
          host: new URL(url).host,
          accept: "text/html",
          ...(cookie ? { cookie } : {}),
          ...(country ? { "x-vercel-ip-country": country } : {}),
          ...(language ? { "accept-language": language } : {}),
        },
      }),
      event
    );
  const target = (response: Response) => {
    const location = response.headers.get("location");
    return location ? `${response.status} ${new URL(location).pathname}${new URL(location).search}` : `${response.status}`;
  };

  // Bina zaban ka address → mulk / pasand ki zaban par (307).
  const autoPk = await call("https://test.example.com/", "", "PK");
  check("/ + Pakistan → /ur (307)", target(autoPk) === "307 /ur", target(autoPk));
  check("/ + Saudi Arabia → /ar", target(await call("https://test.example.com/", "", "SA")) === "307 /ar");
  check("/ + USA → /en", target(await call("https://test.example.com/", "", "US")) === "307 /en");
  check("/ + mulk maloom nahi + browser Arabic → /ar", target(await call("https://test.example.com/", "", "", "ar-EG,ar;q=0.9")) === "307 /ar");
  check("/ + kuch maloom nahi → /ur", target(await call("https://test.example.com/")) === "307 /ur");
  check("khud chuni zaban (cookie en) Pakistan mein bhi → /en", target(await call("https://test.example.com/", "kq_lang=en", "PK")) === "307 /en");
  check(
    "certificate ka QR link: UAE mein Arabic, Pakistan mein Urdu, baqi English (sawal ? bhi saath)",
    target(await call("https://test.example.com/verify/KQ-7F3K-9M2P-4XQA?x=1", "", "AE")) === "307 /ar/verify/KQ-7F3K-9M2P-4XQA?x=1" &&
      target(await call("https://test.example.com/verify/KQ-7F3K-9M2P-4XQA", "", "PK")) === "307 /ur/verify/KQ-7F3K-9M2P-4XQA" &&
      target(await call("https://test.example.com/verify/KQ-7F3K-9M2P-4XQA", "", "GB")) === "307 /en/verify/KQ-7F3K-9M2P-4XQA"
  );
  check(
    "auto redirect cache nahi hota + portal ka nishan",
    (autoPk.headers.get("cache-control") || "").includes("no-store") && autoPk.headers.get("x-ai-test-portal") === "1" && !autoPk.headers.get("set-cookie")
  );

  const root = await call("https://test.example.com/ur");
  check("test domain /ur → /ai-test (rewrite)", (root.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test"));
  const register = await call("https://test.example.com/ur/register?x=1");
  check(
    "test domain /register → /ai-test/register",
    (register.headers.get("x-middleware-rewrite") || "").includes("/ai-test/register")
  );
  check("portal jawab par x-ai-test-portal nishan", root.headers.get("x-ai-test-portal") === "1");
  // Vercel bina-www ko www par bhejta hai (kabiliq.com → www.kabiliq.com): dono par portal.
  const www = await call("https://www.test.example.com/en");
  check(
    "www.test.example.com /en → /ai-test (settings mein bina www)",
    (www.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test") && www.headers.get("x-ai-test-portal") === "1"
  );
  const wwwRegister = await call("https://www.test.example.com/ar/register");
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
  const verifyForm = await call("https://test.example.com/ur/verify");
  const verifyResult = await call("https://test.example.com/ur/verify/KQ-7F3K-9M2P-4XQA");
  check("verify form index, verify natija noindex", !verifyForm.headers.get("x-robots-tag") && (verifyResult.headers.get("x-robots-tag") || "").includes("noindex"));
  check("test domain par andar ka base 'root'", root.headers.get("x-middleware-request-x-ai-test-base") === "root");
  // Zaban URL mein: /ur, /en, /ar — ye address kabhi redirect nahi hote (mulk kuch bhi ho).
  const enHome = await call("https://test.example.com/en", "", "PK");
  check(
    "/en (Pakistan se) → andar /ai-test, zaban en, redirect / cookie nahi, index ho sakta",
    (enHome.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test") &&
      enHome.headers.get("x-middleware-request-x-kq-lang") === "en" &&
      !enHome.headers.get("location") &&
      !enHome.headers.get("set-cookie") &&
      !enHome.headers.get("x-robots-tag")
  );
  check("layout ko mulk ki zaban (mashware ki patti ke liye)", enHome.headers.get("x-middleware-request-x-kq-geo-lang") === "ur" && !root.headers.get("x-middleware-request-x-kq-geo-lang"));
  check("/ur → zaban ur, cookie nahi", root.headers.get("x-middleware-request-x-kq-lang") === "ur" && !root.headers.get("set-cookie"));
  const indexable = await Promise.all(["/en/programs", "/ur/faq", "/ar/certificate", "/ur/guidelines", "/en/privacy"].map((path) => call(`https://test.example.com${path}`)));
  check("naye pages (programs, faq, certificate, guidelines) index ho sakte hain", indexable.every((response) => !response.headers.get("x-robots-tag") && response.headers.get("x-middleware-rewrite")));
  const dashboard = await call("https://test.example.com/ur/dashboard");
  check("/ur/dashboard noindex", (dashboard.headers.get("x-robots-tag") || "").includes("noindex"));
  const arVerify = await call("https://test.example.com/ar/verify");
  check(
    "/ar/verify → /ai-test/verify, zaban ar, index",
    (arVerify.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test/verify") &&
      arVerify.headers.get("x-middleware-request-x-kq-lang") === "ar" &&
      !arVerify.headers.get("x-robots-tag")
  );
  const enRegister = await call("https://test.example.com/en/register");
  check("/en/register noindex", (enRegister.headers.get("x-robots-tag") || "").includes("noindex"));
  const urPrefixed = await call("https://test.example.com/ur/verify?x=1", "kq_lang=en", "US");
  check("/ur/verify (cookie en, USA) → Urdu hi (rewrite, redirect nahi)", !urPrefixed.headers.get("location") && urPrefixed.headers.get("x-middleware-request-x-kq-lang") === "ur");
  const cookieEn = await call("https://test.example.com/verify/KQ-7F3K-9M2P-4XQA", "kq_lang=en");
  check("cookie en + bina zaban → /en/... (307)", target(cookieEn) === "307 /en/verify/KQ-7F3K-9M2P-4XQA");
  const cookieUr = await call("https://test.example.com/", "kq_lang=ur", "US");
  check("cookie ur + / (USA) → /ur", target(cookieUr) === "307 /ur");
  const notLocale = await call("https://test.example.com/english", "", "PK");
  check("/english zaban nahi → /ur/english", target(notLocale) === "307 /ur/english");
  const privacy = await call("https://test.example.com/ar/privacy");
  check("/ar/privacy index ho sakta", !privacy.headers.get("x-robots-tag") && (privacy.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test/privacy"));
  // Google mein nishan: favicon / logo ki tasveer redirect ya "noindex" ke baghair.
  const icon = await call("https://test.example.com/icon/192", "kq_lang=en", "PK");
  check(
    "/icon/192 → tasveer (zaban ka redirect nahi, noindex nahi)",
    (icon.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test/icon/192") && !icon.headers.get("location") && !icon.headers.get("x-robots-tag")
  );
  const favicon = await call("https://test.example.com/favicon.ico");
  check("test domain /favicon.ico → Kabiliq ka nishan", (favicon.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test/icon/48"));
  const mainFavicon = await call("https://www.alfarooq.example/favicon.ico");
  check("main domain /favicon.ico → apni (rewrite nahi)", !mainFavicon.headers.get("x-middleware-rewrite") && !mainFavicon.headers.get("location"));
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
  const localKabiliq = await call("http://localhost:3000/kabiliq/ur/register");
  check(
    "localhost /kabiliq/ur/register → andar /ai-test/register, base /kabiliq",
    (localKabiliq.headers.get("x-middleware-rewrite") || "").includes("/ai-test/register") &&
      localKabiliq.headers.get("x-middleware-request-x-ai-test-base") === "/kabiliq"
  );
  check("localhost /kabiliq/register → /kabiliq/ur/register (307)", target(await call("http://localhost:3000/kabiliq/register")) === "307 /kabiliq/ur/register");
  check("localhost /kabiliq (USA) → /kabiliq/en", target(await call("http://localhost:3000/kabiliq", "", "US")) === "307 /kabiliq/en");
  const home = await call("https://www.alfarooq.example/");
  check("main domain home → koi tabdeeli nahi", !home.headers.get("x-middleware-rewrite") && !home.headers.get("location"));

  // Admin ne domain badla: 60s se purani yaad par pehli hi request naya domain le.
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ testDomain: "new-test.example.com" }), {
      headers: { "content-type": "application/json" },
    })) as typeof fetch;
  const realNow = Date.now;
  Date.now = () => realNow() + 61_000;
  const changed = await call("https://new-test.example.com/ur");
  Date.now = realNow;
  check(
    "domain badla → 60s baad pehli request par naya domain (main site nahi)",
    (changed.headers.get("x-middleware-rewrite") || "").endsWith("/ai-test")
  );
  globalThis.fetch = (async () => {
    throw new Error("down");
  }) as typeof fetch;
  Date.now = () => realNow() + 200_000;
  const down = await call("https://new-test.example.com/ur/register");
  Date.now = realNow;
  check(
    "host API band → purana domain hi chalta rahe",
    (down.headers.get("x-middleware-rewrite") || "").includes("/ai-test/register")
  );
  // ── Thanda (cold) isolate: har resolver ki apni yaad-dasht (src/lib/ai-test/test-host.ts) ──
  const ORIGIN = "https://www.test.example.com";
  const noWait = () => undefined;
  let lookups = 0;
  let lookupFails = true;
  let answer = "test.example.com";
  globalThis.fetch = (async () => {
    lookups += 1;
    if (lookupFails) throw new Error("cold function, timeout");
    return new Response(JSON.stringify({ testDomain: answer }), { headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  const cold = createTestHostResolver();
  check("thanda isolate + lookup nakaam → domain maloom nahi (\"\")", (await cold(ORIGIN, noWait)) === "" && lookups === 1);
  check("nakaami ke foran baad (2s ke andar) dobara intezar nahi", (await cold(ORIGIN, noWait)) === "" && lookups === 1);
  lookupFails = false;
  Date.now = () => realNow() + 2_100;
  check("nakaami yaad nahi rakhi jati: 2s baad agli request par sahi domain", (await cold(ORIGIN, noWait)) === "test.example.com" && lookups === 2);
  lookupFails = true;
  Date.now = () => realNow() + 300_000;
  check("sahi jawab milne ke baad lookup band → wahi domain chalta rahe", (await cold(ORIGIN, noWait)) === "test.example.com");
  Date.now = realNow;

  // Build ke waqt ka domain (next.config.ts → KABILIQ_BAKED_HOST): lookup band ho tab bhi pehli hi request par sahi.
  lookups = 0;
  const background: Array<Promise<unknown>> = [];
  const baked = createTestHostResolver(" Test.Example.com ");
  check("build ka domain: thande isolate ki pehli request par foran (lookup nakaam ho tab bhi)", (await baked(ORIGIN, (work) => background.push(work))) === "test.example.com");
  await Promise.all(background);
  check("build ka domain: peeche se taaza jawab bhi mangwaya (request ko roke baghair)", lookups === 1 && background.length === 1, { lookups, background: background.length });
  check("build ka domain: lookup nakaam raha → build wala domain hi", (await baked(ORIGIN, noWait)) === "test.example.com");
  lookupFails = false;
  answer = "";
  Date.now = () => realNow() + 61_000;
  check("admin ne domain hata diya → taaza jawab build wale domain par ghalib", (await baked(ORIGIN, noWait)) === "");
  answer = "new.example.com";
  Date.now = () => realNow() + 130_000;
  check("admin ne domain badla → naya domain", (await baked(ORIGIN, noWait)) === "new.example.com");
  Date.now = realNow;
  globalThis.fetch = realFetch;

  // ── Catalog (BBTE + BMFQ — scripts/kabiliq-catalog/data.ts) ke data ki sehat ──────────────
  const catalogCount = catalogTotals();
  check("catalog: 13 programs, 324 technologies (BBTE 283 + BMFQ 41)", catalogCount.programs === 13 && catalogCount.trades === 324 && catalogCount.bbte === 283 && catalogCount.bmfq === 41, catalogCount);
  check(
    "catalog: har program / technology ke teeno naam (Urdu / Arabic apne rasm-ul-khat mein), admin ki lambai ke andar",
    CATALOG.every(
      (program) =>
        program.en.trim() === program.en &&
        program.en.length <= 120 &&
        hasArabicScript(program.ur) &&
        hasArabicScript(program.ar) &&
        program.trades.every((trade) => trade.en.trim() === trade.en && trade.en.length <= 160 && hasArabicScript(trade.ur) && hasArabicScript(trade.ar) && trade.ur.length <= 160 && trade.ar.length <= 160)
    )
  );
  check("catalog: program ke naam alag alag", new Set(CATALOG.map((program) => normalizeName(program.en))).size === CATALOG.length);
  const repeated = CATALOG.filter((program) => new Set(program.trades.map((trade) => normalizeName(trade.en))).size !== program.trades.length).map((program) => program.key);
  check("catalog: ek program ke andar koi technology dohrayi nahi", repeated.length === 0, repeated);
  check(
    "catalog: zeli group maujood aur teeno zabanon mein",
    CATALOG.every((program) => program.trades.every((trade) => !trade.group || (Boolean(GROUPS[trade.group]) && hasArabicScript(GROUPS[trade.group].ur) && hasArabicScript(GROUPS[trade.group].ar))))
  );
  check(
    "catalog: medical sirf BMFQ; har medical trade ke AI topics (≤ 2000 huroof), technical ke nahi",
    CATALOG.every(
      (program) =>
        (program.source === "bmfq") === (program.field === "medical") &&
        program.trades.every((trade) => (program.field === "medical" ? Boolean(trade.topics) && (trade.topics || "").length <= 2000 : !trade.topics))
    )
  );
  const untidy = CATALOG.flatMap((program) => program.trades.filter((trade) => /\s{2,}|Duration|Developmal/.test(trade.en) || /^[A-Z &]{9,}$/.test(trade.en)).map((trade) => trade.en));
  check("catalog: board ki likhai ki ghaltiyan durust (faaltu space, poore bare huroof, \"Duration\")", untidy.length === 0, untidy);
  check("catalog: naam milane ka qaida", normalizeName("Bio-Medical  TECHNICIAN") === normalizeName("bio medical technician") && normalizeName("Dies & Mould") === normalizeName("Dies and Mould"));
  check(
    "program ka nishan naam se (Post DAE ≠ DAE; medical ke apne)",
    programIcon({ en: "Post DAE Diploma", field: "technical" }) !== programIcon({ en: "Diploma of Associate Engineer (DAE)", field: "technical" }) &&
      programIcon({ en: "Medical Diploma (One Year)", field: "medical" }) !== programIcon({ en: "Medical Diploma (Two Years)", field: "medical" }) &&
      Boolean(programIcon({ en: "کوئی نیا پروگرام", field: "technical" }))
  );

  check(
    "analytics: referrer — apni site ka number nikal kar, bahar ka sirf domain + raasta, ghalat → khali",
    analyticsReferrer("https://www.kabiliq.com/ur/verify/KQ-1234?x=1", "https://www.kabiliq.com") === "https://www.kabiliq.com/ur/verify/result" &&
      analyticsReferrer("https://www.google.com/search?q=naam", "https://www.kabiliq.com") === "https://www.google.com/search" &&
      analyticsReferrer("nahi", "https://www.kabiliq.com") === "" &&
      analyticsReferrer("", "https://www.kabiliq.com") === ""
  );
  const gaFields = analyticsPageFields({ origin: "https://www.kabiliq.com", pathname: "/ar/verify/KQ-7F3K-9M2P-4XQA" }, "");
  check(
    "analytics: har hit ke khane (set) mein number nahi",
    gaFields.page_location === "https://www.kabiliq.com/ar/verify/result" && gaFields.page_path === "/ar/verify/result" && !JSON.stringify(gaFields).includes("KQ-"),
    gaFields
  );

  // ── AI se zyada sawal mange, kam aaye: minimum tak qubool, us se kam par error ──────────────
  const spareRaw = JSON.stringify({ mcqs: [
    { question: "Q1?", options: ["a", "b", "c", "d"], correctIndex: 0 },
    { question: "Q2?", options: ["a", "b", "c", "d"], correctIndex: 1 },
    { question: "Q2?", options: ["a", "b", "c", "d"], correctIndex: 1 },
    { question: "Q3?", options: ["a", "a", "c", "d"], correctIndex: 1 },
  ] });
  check("parse: 5 mange, 2 theek aaye, minimum 2 → 2 qubool", parseGeneratedQuestions(spareRaw, 0, 5, { mcq: 2 }).mcqs.length === 2);
  let strictFailed = false;
  try {
    parseGeneratedQuestions(spareRaw, 0, 3);
  } catch {
    strictFailed = true;
  }
  check("parse: minimum na diya ho to poore chahiye (3 mange, 2 aaye → error)", strictFailed);

  // ── Bareek naqsh ki file (public/kabiliq-guilloche.svg) — hisaab se bani ho aur address taaza ──
  const guillocheFile = readFileSync("public/kabiliq-guilloche.svg", "utf8").replace(/\r\n/g, "\n");
  check(
    "guilloche: public/kabiliq-guilloche.svg aur us ka address hisaab ke mutabiq (warna: npx tsx scripts/kabiliq-guilloche.ts)",
    guillocheFile === guillocheSvg() && GUILLOCHE_URL === guillocheUrl() && /^\/kabiliq-guilloche\.svg\?v=[a-z0-9]+$/.test(GUILLOCHE_URL),
    { file: guillocheFile.length, expected: guillocheSvg().length, url: GUILLOCHE_URL }
  );
  check("guilloche: file mein dono phool (kq-rosette, kq-rosette-sm), rang currentColor", ["id=\"kq-rosette\"", "id=\"kq-rosette-sm\"", "currentColor"].every((part) => guillocheFile.includes(part)));

  // ── "Apna shoba talash karein" (src/lib/ai-test/search.ts) ────────────────────────────────
  const finderTrades: FinderTrade[] = [
    ["t1", "سول ٹیکنالوجی", "Civil Technology", 0],
    ["t2", "الیکٹریکل ٹیکنالوجی", "Electrical Technology", 0],
    ["t3", "میڈیکل لیبارٹری ٹیکنیشن", "Medical Laboratory Technician", 1],
    ["t4", "فني المختبرات الطبية", "", 1],
    ["t5", "گم شدہ", "Orphan", 9],
  ];
  const finder = buildFinderIndex({
    programs: [
      { id: "p1", name: "ڈپلومہ آف ایسوسی ایٹ انجینئر (DAE)", en: "Diploma of Associate Engineer (DAE)", medical: false },
      { id: "p2", name: "میڈیکل ڈپلومہ (دو سالہ)", en: "Medical Diploma (Two Years)", medical: true },
    ],
    trades: finderTrades,
  });
  check("talash: jis technology ka program na ho woh fehrist mein nahi", finder.length === 4);
  check("talash: English lafz se Urdu naam wali technology", searchFinder(finder, "civil")[0]?.id === "t1" && searchFinder(finder, "CIVIL tech")[0]?.id === "t1");
  check("talash: Urdu lafz se", searchFinder(finder, "الیکٹریکل")[0]?.id === "t2");
  check("talash: program ke naam se us ki technologies", searchFinder(finder, "dae").length === 2 && searchFinder(finder, "دو سالہ").length === 2);
  check("talash: har lafz ka milna zaroori", searchFinder(finder, "medical civil").length === 0 && searchFinder(finder, "lab tech")[0]?.id === "t3");
  check("talash: Urdu / Arabic keyboard ke huroof barabar (ي = ی، ك = ک)", normalizeSearch("فني كتاب") === normalizeSearch("فنی کتاب") && searchFinder(finder, "فنی المختبرات")[0]?.id === "t4");
  check("talash: naam ke shuru se milne wala pehle", searchFinder(finder, "tech")[0]?.id === "t1" && searchFinder(finder, "medical")[0]?.id === "t3");
  check("talash: khali / sirf nishan → kuch nahi; ginti; hadd", searchFinder(finder, "  ").length === 0 && searchFinder(finder, "--").length === 0 && countFinder(finder, "technology") === 2 && searchFinder(finder, "t", 1).length === 1);

  // ── Technology ka zeli group ──────────────────────────────────────────────────────────────
  check(
    "zeli group: is zaban ka, warna English, warna khali",
    pickGroup({ en: { name: "A", group: "Civil" }, ur: { name: "ا", group: "سول" } }, "ur") === "سول" && pickGroup({ en: { name: "A", group: "Civil" } }, "ar") === "Civil" && pickGroup({}, "en") === ""
  );
  const regrouped = mergeI18n({ en: { name: "A", group: "Civil" }, ur: { name: "ا", group: "سول" } }, { en: { name: "B" }, ur: { name: "" } }, TECHNOLOGY_I18N_FIELDS);
  check("admin naam badle / mitaye → group mehfooz", regrouped.en?.name === "B" && regrouped.en?.group === "Civil" && regrouped.ur?.group === "سول" && !regrouped.ur?.name, regrouped);

  // ── Google Analytics ko jane wala raasta ──────────────────────────────────────────────────
  check(
    "analytics: certificate ka number aur sawal (query) address se nikal jate hain",
    analyticsPagePath("/en/verify/KQ-7F3K-9M2P-4XQA") === "/en/verify/result" &&
      analyticsPagePath("/kabiliq/ur/verify/kq-1?x=1") === "/kabiliq/ur/verify/result" &&
      analyticsPagePath("/ur/verify") === "/ur/verify" &&
      analyticsPagePath("/en/guidelines?trade=abc") === "/en/guidelines" &&
      analyticsPagePath("") === "/"
  );

  // ── Course outlines ──────────────────────────────────────────────────────────────────────
  console.log("\n▶ Course outlines (test isi outline se)");
  check(
    "outline key: qausain hat-te, & → and, sirf a-z 0-9 -",
    outlineKey("Civil Technology (DAE)") === "civil-technology" &&
      outlineKey("Heating, Ventilation & Air Conditioning") === "heating-ventilation-and-air-conditioning" &&
      /^[a-z0-9-]+$/.test(outlineKey("Food & Beverage — Service"))
  );
  const outlineFile = JSON.parse(readFileSync("src/lib/ai-test/outlines.json", "utf8")) as OutlineFile;
  const catalogKeys = [...new Set(CATALOG.flatMap((program) => program.trades.map((trade) => outlineKey(trade.en))))];
  check("har catalog course ka outline maujood", catalogKeys.every((key) => Boolean(outlineFile.outlines[key])), catalogKeys.filter((key) => !outlineFile.outlines[key]));
  const badOutlines = Object.entries(outlineFile.outlines).filter(([, entry]) => {
    try {
      validateOutline(entry);
      return false;
    } catch {
      return true;
    }
  });
  check(`tamam ${outlineCount()} outlines durust (5 level, teeno zabanen, koi topic dohraya nahi)`, badOutlines.length === 0, badOutlines.map(([key]) => key));
  // Urdu / Arabic mein "SQL", "CAD/CAM" jaisi chand istilahat Latin mein hi likhi jati hain — 99% se zyada apne rasm-ul-khat mein.
  const nativeTopics = Object.values(outlineFile.outlines).flatMap((entry) => entry.levels.flatMap((level) => [...level.ur, ...level.ar]));
  check(
    "outline: English topics mein Urdu / Arabic nahi; Urdu / Arabic topics apne rasm-ul-khat mein",
    Object.values(outlineFile.outlines).every((entry) => entry.levels.every((level) => level.en.every((topic) => !hasArabicScript(topic)))) &&
      nativeTopics.filter(hasArabicScript).length / nativeTopics.length > 0.99
  );
  check(
    "technology → outline (i18n English naam, warna asal naam)",
    technologyOutlineKey({ name: "سول ٹیکنالوجی", i18n: { en: { name: "Civil Technology" } } }) === "civil-technology" &&
      technologyOutlineKey({ name: "Civil Technology" }) === "civil-technology" &&
      technologyOutlineKey({ name: "Kuch bhi nahi 123" }) === null
  );
  const civil = getOutline("civil-technology")!;
  const civilView = outlineView("civil-technology", "ur")!;
  check("outline view: Urdu topics, 5 level", civilView.levels.length === 5 && civilView.levels[0].topics.every(hasArabicScript) && civilView.topicCount > 25);
  const lvl1 = outlineTopicsForLevel(civil, 1);
  const lvl4 = outlineTopicsForLevel(civil, 4);
  check(
    "level 4 = level 4 ke apne + level 1–3 ke tamam topics (English)",
    lvl1.earlier.length === 0 &&
      lvl4.current.join("|") === civil.levels[3].en.join("|") &&
      lvl4.earlier.length === civil.levels.slice(0, 3).reduce((sum, level) => sum + level.en.length, 0)
  );
  let seed = 7;
  const rng = (max: number) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed % max;
  };
  const dealt = createTopicDealer(lvl4, rng).deal(23);
  const fromCurrent = dealt.filter((topic) => lvl4.current.includes(topic)).length;
  check("topics baantna: ~55% apne level se, baqi pichle levels se", dealt.length === 23 && fromCurrent >= 11 && fromCurrent <= 14, fromCurrent);
  check("topics baantna: sab topics outline ke andar", dealt.every((topic) => lvl4.current.includes(topic) || lvl4.earlier.includes(topic)));
  const firstRound = createTopicDealer(lvl4, rng).deal(lvl4.current.length);
  check("topics baantna: chhote paper mein apne level ka koi topic do dafa nahi", new Set(firstRound.filter((topic) => lvl4.current.includes(topic))).size === firstRound.filter((topic) => lvl4.current.includes(topic)).length);
  check("level 1: sirf apne topics", createTopicDealer(lvl1, rng).deal(8).every((topic) => lvl1.current.includes(topic)));
  const outlinePrompt = buildQuestionPrompt({ ...request, outline: lvl4 }, "mcq", { index: 0, total: 1, count: 3, topics: dealt.slice(0, 3) }).user;
  check(
    "prompt: outline ke topics + ratta nahi; group / focus wali line nahi",
    outlinePrompt.includes("COURSE OUTLINE") && dealt.slice(0, 3).every((topic) => outlinePrompt.includes(topic)) && !outlinePrompt.includes("extra weight") && !outlinePrompt.includes("Split the syllabus")
  );
  const outlineReview = buildReviewPrompt({ ...request, outline: lvl4 }, "mcq", [{ question: "Q?", options: ["a", "b", "c", "d"], correctIndex: 0 }]).user;
  check("jaiza: outline se bahar wala sawal rad", outlineReview.includes("outside the course outline") && outlineReview.includes(lvl4.current[0]));

  check(
    "AI ka JSON: baad mein faltu matn / doosra object ho to pehla mukammal object (string ke andar } bhi theek)",
    (extractJsonObject('{"mcqs":[{"q":"a } b"}]}\n{"extra":1}') as { mcqs: Array<{ q: string }> }).mcqs[0].q === "a } b" &&
      (extractJsonObject('Here: {"a":1} note: use {x}') as { a: number }).a === 1
  );

  // ── Doosri technology mein test ──────────────────────────────────────────────────────────
  console.log("\n▶ Doosri technology / naya test");
  check(
    "test chal raha / jaize mein → kuch nahi badal sakta",
    examChangeMode("in_progress", "none") === "locked" && examChangeMode("under_review", "none") === "locked" && examChangeMode("ready", "none", false) === "locked"
  );
  check("pass / fail ke baad moqe khatam → naya test (nayi fees)", examChangeMode("passed", "passed") === "new" && examChangeMode("payment", "failed") === "new");
  check("admin ka 'dobara test band' → locked (student khud nahi khol sakta)", examChangeMode("blocked", "failed") === "locked");
  check("fees se pehle / intezar mein → sirf chunao badle", examChangeMode("payment", "none") === "change" && examChangeMode("ready", "none") === "change" && examChangeMode("waiting_allow", "none") === "change");

  // ── Test ke dauran zaban ──────────────────────────────────────────────────────────────────
  console.log("\n▶ Test ke dauran zaban badalna");
  const paperShort = [{ question: "Why does a fuse blow?", expectedAnswer: "Overcurrent heats the element." }];
  const paperMcqs = [{ question: "Unit of resistance?", options: ["Ohm", "Volt", "Watt", "Amp"], correctIndex: 0 }];
  const translatePrompt = buildTranslatePrompt(paperShort, paperMcqs, "ur");
  check("tarjume ka prompt: sawal + options, jawab ki kunji nahi", translatePrompt.user.includes("Why does a fuse blow?") && translatePrompt.user.includes("Watt") && !translatePrompt.user.includes("Overcurrent"));
  const translated = parseTranslation('{"short":[{"id":"S1","q":"فیوز کیوں اڑتا ہے؟"}],"mcqs":[{"id":"M1","q":"مزاحمت کی اکائی؟","o":["1) اوہم","2) وولٹ","3) واٹ","4) ایمپیئر"]}]}', paperShort, paperMcqs);
  check("tarjuma parhna: id + options ke number, number hata kar mehfooz", translated.short[0] === "فیوز کیوں اڑتا ہے؟" && translated.mcqs[0].options[0] === "اوہم" && translated.mcqs[0].options.length === 4);
  let wrongCount = false;
  try {
    parseTranslation('{"short":[],"mcqs":[{"q":"x","o":["a","b","c","d"]}]}', paperShort, paperMcqs);
  } catch {
    wrongCount = true;
  }
  let wrongOptions = false;
  try {
    parseTranslation('{"short":[{"q":"x"}],"mcqs":[{"q":"x","o":["a","b","c"]}]}', paperShort, paperMcqs);
  } catch {
    wrongOptions = true;
  }
  check("tarjuma: ginti / options ghalat → rad", wrongCount && wrongOptions);
  const mergedPaper = withTranslation(paperShort, paperMcqs, "ur", translated);
  check(
    "tarjuma mehfooz: sahih jawab wahi, asal sawal wahi; zaban maujood",
    mergedPaper.mcqs[0].correctIndex === 0 &&
      mergedPaper.mcqs[0].question === "Unit of resistance?" &&
      paperHasLanguage("en", mergedPaper.short, mergedPaper.mcqs, "ur") &&
      paperHasLanguage("en", mergedPaper.short, mergedPaper.mcqs, "en") &&
      !paperHasLanguage("en", mergedPaper.short, mergedPaper.mcqs, "ar")
  );
  const freqMcqs = [{ question: "Mains frequency in Pakistan?", options: ["50 Hz", "60 Hz", "100 Hz", "25 Hz"], correctIndex: 0 }];
  const throwsTr = (raw: string, s = paperShort, m: typeof freqMcqs = freqMcqs) => {
    try {
      parseTranslation(raw, s, m);
      return false;
    } catch {
      return true;
    }
  };
  check(
    "tarjuma: sawal / options ki tarteeb badli → rad",
    throwsTr('{"short":[{"id":"S1","q":"x"}],"mcqs":[{"id":"M2","q":"a","o":["1) 50","2) 60","3) 100","4) 25"]}]}') &&
      throwsTr('{"short":[{"id":"S1","q":"x"}],"mcqs":[{"id":"M1","q":"a","o":["2) 60","1) 50","3) 100","4) 25"]}]}') &&
      throwsTr('{"short":[{"q":"x"}],"mcqs":[{"q":"a","o":["50","60","100","25"]}]}')
  );
  check(
    "tarjuma: number sahih magar adad doosre option ke (jagah badli) → rad; adad lafzon mein → theek",
    throwsTr('{"short":[{"id":"S1","q":"x"}],"mcqs":[{"id":"M1","q":"a","o":["1) 25 Hz","2) 50 Hz","3) 60 Hz","4) 100 Hz"]}]}') &&
      !throwsTr('{"short":[{"id":"S1","q":"x"}],"mcqs":[{"id":"M1","q":"a","o":["1) پچاس","2) ساٹھ","3) سو","4) پچیس"]}]}') &&
      !throwsTr('{"short":[{"id":"S1","q":"x"}],"mcqs":[{"id":"M1","q":"a","o":["١) ٥٠ ہرٹز","٢) ٦٠ ہرٹز","3. 100 ہرٹز","(4) 25 ہرٹز"]}]}')
  );
  check("adad: Arabi hindse / hazar ka comma barabar", numbersIn("١٬٠٠٠ واٹ") === "1000" && numbersIn("1,000 W") === "1000" && numbersIn("٣٫٥ mm") === "3.5");
  const bigShort = Array.from({ length: 8 }, (_, i) => ({ question: `S${i + 1}`, expectedAnswer: "x" }));
  const bigMcqs = Array.from({ length: 15 }, (_, i) => ({ question: `Q${i + 1}`, options: ["a", "b", "c", "d"], correctIndex: 0 }));
  const trChunks = missingChunks(bigShort, bigMcqs, "ar");
  check(
    "Level 5 paper: short ek hissa, MCQ 6-6 (asal number wahi)",
    trChunks.length === 4 && trChunks[0].short.length === 8 && trChunks[2].mcqs.join() === "6,7,8,9,10,11" && buildTranslatePrompt(bigShort, bigMcqs, "ar", trChunks[2]).user.includes("M7. Q7")
  );
  const part = parseTranslation(
    JSON.stringify({ short: [], mcqs: trChunks[2].mcqs.map((i) => ({ id: `M${i + 1}`, q: `ق${i + 1}`, o: ["1) أ", "2) ب", "3) ج", "4) د"] })) }),
    bigShort,
    bigMcqs,
    trChunks[2]
  );
  const withUr = bigMcqs.map((m) => ({ ...m, tr: { ur: { question: "u", options: ["1", "2", "3", "4"] } } }));
  const partial = applyTranslation(bigShort, withUr, "ar", [{ chunk: trChunks[2], paper: part }]);
  check(
    "aadha tarjuma: sirf woh hissa jura, doosri zaban mehfooz, zaban abhi nahi dikhti, agli dafa sirf baqi",
    partial.mcqs[6].tr?.ar?.question === "ق7" &&
      partial.mcqs[6].tr?.ur?.question === "u" &&
      partial.mcqs[6].correctIndex === 0 &&
      !paperHasLanguage("en", partial.short, partial.mcqs, "ar") &&
      missingChunks(partial.short, partial.mcqs, "ar").flatMap((c) => c.mcqs).join() === "0,1,2,3,4,5,12,13,14"
  );

  // ── Hifazat ───────────────────────────────────────────────────────────────────────────────
  console.log("\n▶ Hifazat (CSRF, file ki qisam, ghalat koshishon ki hadd)");
  const hosts = ["www.kabiliq.com", null];
  check(
    "CSRF: doosri website se POST / DELETE rad; apni site, GET aur bina Origin theek",
    isCrossSiteWrite("POST", "/api/ai-test/payment", "https://evil.example", hosts) &&
      isCrossSiteWrite("DELETE", "/api/courses/1", "null", hosts) &&
      !isCrossSiteWrite("POST", "/api/ai-test/payment", "https://www.kabiliq.com", hosts) &&
      !isCrossSiteWrite("GET", "/api/ai-test/me", "https://evil.example", hosts) &&
      !isCrossSiteWrite("POST", "/api/cron/x", null, hosts) &&
      !isCrossSiteWrite("POST", "/ur/register", "https://evil.example", hosts)
  );
  const bytesOf = (text: string) => new Uint8Array(Buffer.from(text, "latin1"));
  check(
    "slip: asal bytes se qisam — JPG / PNG / WEBP / HEIC / PDF haan",
    sniffSlip(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]))?.mime === "image/jpeg" &&
      sniffSlip(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.mime === "image/png" &&
      sniffSlip(bytesOf("RIFF\x00\x00\x00\x00WEBPVP8 "))?.mime === "image/webp" &&
      sniffSlip(bytesOf("\x00\x00\x00\x18ftypheic\x00\x00"))?.mime === "image/heic" &&
      sniffSlip(bytesOf("%PDF-1.7\n"))?.mime === "application/pdf"
  );
  check(
    "slip: SVG / HTML / script (chahe naam .jpg ho) → rad",
    sniffSlip(bytesOf('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')) === null &&
      sniffSlip(bytesOf("<!doctype html><script>x</script>")) === null &&
      sniffSlip(new Uint8Array([])) === null &&
      !SAFE_SLIP_MIMES.has("image/svg+xml")
  );
  check(
    "recording: sirf jaani pehchani video / audio qisam",
    recordingMime("video/webm;codecs=vp9,opus") === "video/webm" && recordingMime("video/mp4") === "video/mp4" && recordingMime("text/html") === "video/webm" && recordingMime("video/../html") === "video/webm"
  );
  const rlKeys = ["test:email:a", "test:ip:1"];
  clearAttempts(rlKeys);
  const t0 = 1_000_000;
  for (let index = 0; index < 5; index += 1) recordAttempt(rlKeys, 60_000, t0);
  check(
    "hadd: 5 ghalat koshishon ke baad ruk jao, waqt guzarne par phir ijazat",
    rateLimitWait([{ key: rlKeys[0], limit: 5 }], t0 + 1000) === 59 &&
      rateLimitWait([{ key: rlKeys[0], limit: 6 }], t0 + 1000) === 0 &&
      rateLimitWait([{ key: rlKeys[0], limit: 5 }], t0 + 61_000) === 0
  );
  clearAttempts([rlKeys[0]]);
  check("hadd: sahih login par email ki ginti saaf (IP ki baqi)", rateLimitWait([{ key: rlKeys[0], limit: 1 }], t0) === 0 && rateLimitWait([{ key: rlKeys[1], limit: 5 }], t0) > 0);
  check(
    "domain check: IP address / localhost / andar ke naam par server request nahi",
    !isPublicDomainName("169.254.169.254") && !isPublicDomainName("127.0.0.1") && !isPublicDomainName("api.localhost") && !isPublicDomainName("db.internal") && isPublicDomainName("www.kabiliq.com")
  );
  const relKey = "test:release";
  clearAttempts([relKey]);
  recordAttempt([relKey], 60_000, t0);
  recordAttempt([relKey], 60_000, t0);
  releaseAttempt([relKey]);
  check(
    "hadd: sahih nikli koshish wapas (ginti ek kam)",
    rateLimitWait([{ key: relKey, limit: 1 }], t0 + 1000) > 0 && rateLimitWait([{ key: relKey, limit: 2 }], t0 + 1000) === 0
  );
  releaseAttempt([relKey]);
  releaseAttempt([relKey]);
  recordAttempt([relKey], 60_000, t0);
  check(
    "hadd: wapsi zero se neeche nahi jati (phir ek koshish = ginti 1)",
    rateLimitWait([{ key: relKey, limit: 1 }], t0 + 1000) > 0 && rateLimitWait([{ key: relKey, limit: 2 }], t0 + 1000) === 0
  );
  const tp = 5_000_000;
  recordAttempt(["prune:first"], 3_600_000, tp);
  for (let index = 0; index < 20_000; index += 1) recordAttempt([`prune:${index}`], 3_600_000, tp);
  recordAttempt(["prune:last"], 3_600_000, tp);
  check(
    "hadd: memory bhar jaye to sirf purani aadhi chabiyan hatti hain (sab ki ginti saaf nahi)",
    rateLimitWait([{ key: "prune:first", limit: 1 }], tp) === 0 &&
      rateLimitWait([{ key: "prune:15000", limit: 1 }], tp) > 0 &&
      rateLimitWait([{ key: "prune:19999", limit: 1 }], tp) > 0 &&
      rateLimitWait([{ key: "prune:last", limit: 1 }], tp) > 0
  );
  check(
    "domain check: 0x / hindson wale IP roop (0x7f.0.0.1, 2130706433, 10.0.0.1) bhi rad",
    !isPublicDomainName("0x7f.0.0.1") && !isPublicDomainName("2130706433") && !isPublicDomainName("10.0.0.1") && !isPublicDomainName("app.0x7f.example.com") && !isPublicDomainName("")
  );
  check(
    "domain check: asal domain theek (kabiliq.com, vercel.app)",
    isPublicDomainName("kabiliq.com") && isPublicDomainName("www.kabiliq.com") && isPublicDomainName("test-your-skill.vercel.app")
  );

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
