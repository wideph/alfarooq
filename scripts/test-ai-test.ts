/**
 * AI Test module — logic tests (DB / network ke baghair).
 * Chalayein: npm run test:ai-test
 */
import { NextRequest } from "next/server";
import { computeDashboardState, scoreMcqs, type PaymentStateInput } from "../src/lib/ai-test/state";
import { computeDiscount, discountCodeProblem, normalizeDiscountCode } from "../src/lib/ai-test/discount";
import {
  QUESTION_BATCH_SIZE,
  buildQuestionPrompt,
  mergeUniqueQuestions,
  parseGeneratedQuestions,
  shuffleMcq,
  splitBatches,
} from "../src/lib/ai-test/questions";
import { DEFAULT_LEVELS, LEVEL_MCQ_MAX, parseLevel, publicLevels, resolveLevel } from "../src/lib/ai-test/levels";
import { normalizeTestDomain } from "../src/lib/ai-test/settings";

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
  check("entries khatam → masla", discountCodeProblem({ ...code, usedCount: 2 }, now) !== null);
  check("expire → masla", discountCodeProblem({ ...code, expiresAt: new Date("2026-01-01") }, now) !== null);
  check("band → masla", discountCodeProblem({ ...code, isActive: false }, now) !== null);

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
    { level: 4, name: " ", studentNote: "Note", difficulty: "", shortCount: 0, mcqCount: 99, isActive: false },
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
  const shown = publicLevels([custom, resolveLevel(null, 1)]);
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
  const call = (url: string) =>
    middleware(new NextRequest(url, { headers: { host: new URL(url).host, accept: "text/html" } }), event);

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
  const local = await call("http://localhost:3000/ai-test");
  check("localhost /ai-test → redirect nahi", local.status !== 307 && !local.headers.get("location"));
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
