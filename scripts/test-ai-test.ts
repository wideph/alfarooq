/**
 * AI Test module — logic tests (DB / network ke baghair).
 * Chalayein: npm run test:ai-test
 */
import { NextRequest } from "next/server";
import { computeDashboardState, scoreMcqs, type PaymentStateInput } from "../src/lib/ai-test/state";
import { computeDiscount, discountCodeProblem, normalizeDiscountCode } from "../src/lib/ai-test/discount";
import { parseGeneratedQuestions, shuffleMcq } from "../src/lib/ai-test/questions";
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
