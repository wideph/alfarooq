// AI Test module — end-to-end API test (local DB + asal AI key).
const PORT = process.env.E2E_PORT || "3917";
const BASE = `http://localhost:${PORT}`;
const DOMAIN_BASE = `http://127.0.0.1:${PORT}`;
let passed = 0, failed = 0;
const ok = (name, cond, detail) => { if (cond) { passed++; console.log("  ✅", name); } else { failed++; console.log("  ❌", name, detail ?? ""); } };

function jar() {
  const cookies = {};
  return {
    header: () => Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; "),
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
const t0 = Date.now();

console.log("\n▶ Admin setup");
let r = await call(admin, "POST", "/api/auth/login", { email: "e2e-admin@local.test", password: "e2e-pass-123" });
ok("admin login", r.status === 200, r.data);
r = await call(admin, "PUT", "/api/admin/ai-test/settings", {
  testDomain: "127.0.0.1", feeAmount: 1000, bankName: "Meezan Bank", accountTitle: "Alfarooq Services", accountNumber: "0123-4567890",
  iban: "PK00MEZN0001234567890", resetEmail: "wideph6@mail.com", waitHours: 48, attemptsPerFee: 2, shortQuestionCount: 5, mcqCount: 5, questionLanguage: "english",
});
ok("settings save (domain 127.0.0.1)", r.status === 200 && r.data.settings.testDomain === "127.0.0.1", r.data);
r = await call(admin, "POST", "/api/admin/ai-test/diplomas", { name: "DAE" });
const diplomaId = r.data.diploma?.id; ok("diploma add", Boolean(diplomaId), r.data);
r = await call(admin, "POST", "/api/admin/ai-test/technologies", { diplomaTypeId: diplomaId, name: "Computer Information Technology", aiTopics: "MS Office, computer basics, internet, HTML" });
const techId = r.data.technology?.id; ok("technology add", Boolean(techId), r.data);
r = await call(admin, "POST", "/api/admin/ai-test/codes", { code: "FULL100", kind: "percent", value: 100, maxUses: 1 });
ok("code FULL100 (1 entry)", r.status === 200, r.data);
r = await call(admin, "POST", "/api/admin/ai-test/codes", { code: "HALF", kind: "percent", value: 50, maxUses: 5 });
ok("code HALF 50%", r.status === 200, r.data);
r = await call(admin, "POST", "/api/admin/ai-test/instructions", { text: "نئی ہدایت (ٹیسٹ)" });
ok("hidayat add", r.status === 200, r.data);
r = await call(admin, "GET", "/api/admin/ai-test/instructions");
const ids = r.data.instructions.map((i) => i.id);
r = await call(admin, "PUT", "/api/admin/ai-test/instructions", { ids: [ids[ids.length - 1], ...ids.slice(0, -1)] });
r = await call(admin, "GET", "/api/admin/ai-test/instructions");
ok("hidayat tarteeb (aakhri → pehli)", r.data.instructions[0].text === "نئی ہدایت (ٹیسٹ)", r.data.instructions[0]);

console.log("\n▶ Portal pages + domain");
r = await call(jar(), "GET", "/ai-test");
ok("main /ai-test (localhost) 200 + hidayat", r.status === 200 && r.data.includes("نئی ہدایت"), r.status);
r = await call(jar(), "GET", "/", undefined, { base: DOMAIN_BASE });
ok("test domain / → portal (rewrite)", r.status === 200 && r.data.includes("نئی ہدایت") && r.data.includes('href="/register"'), r.status);
r = await call(jar(), "GET", "/register", undefined, { base: DOMAIN_BASE });
ok("test domain /register → register form", r.status === 200 && r.data.includes("Computer Information Technology"), r.status);
r = await call(jar(), "GET", "/admin", undefined, { base: DOMAIN_BASE });
ok("test domain /admin → 404 (admin wahan nahi)", r.status === 404, r.status);

console.log("\n▶ Student register / login");
r = await call(student, "POST", "/api/ai-test/auth/register", { name: "Ali Raza", fatherName: "Muhammad Raza", diplomaTypeId: diplomaId, technologyId: techId, email: "Ali.E2E@Example.com", password: "secret12", disclaimerAccepted: true });
ok("register", r.status === 200, r.data);
r = await call(jar(), "POST", "/api/ai-test/auth/register", { name: "X Y", fatherName: "Z W", diplomaTypeId: diplomaId, technologyId: techId, email: "ali.e2e@example.com", password: "secret12", disclaimerAccepted: true });
ok("same email dobara → 409", r.status === 409);
const other = jar();
r = await call(other, "POST", "/api/ai-test/auth/login", { email: "ali.e2e@example.com", password: "wrong" });
ok("ghalat password → 401", r.status === 401);
r = await call(other, "POST", "/api/ai-test/auth/login", { email: "ALI.E2E@example.com", password: "secret12" });
ok("login (email case-insensitive)", r.status === 200);
r = await call(student, "GET", "/api/ai-test/me");
ok("me → stage payment + bank detail", r.data.state?.stage === "payment" && r.data.settings.accountNumber === "0123-4567890", r.data);
r = await call(student, "POST", "/api/ai-test/attempt/start");
ok("payment se pehle test start → 409", r.status === 409, r.status);

console.log("\n▶ Payment: slip + discount + reject");
r = await call(student, "POST", "/api/ai-test/discount", { code: "half" });
ok("HALF → 500 baqi", r.data.amountDue === 500, r.data);
const png = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));
let form = new FormData(); form.set("code", "HALF"); form.set("slip", new Blob([png], { type: "image/png" }), "slip.png");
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

console.log("\n▶ Test attempt 1 (asal AI)");
let s = Date.now();
r = await call(student, "POST", "/api/ai-test/attempt/start");
const aiMs = Date.now() - s;
const att = r.data.attempt;
ok(`AI sawal bane (${(aiMs / 1000).toFixed(1)}s)`, r.status === 200 && att?.shortQuestions.length === 5 && att?.mcqs.length === 5, r.data);
ok("student ko sahih jawab / expected answer NAHI gaya", !JSON.stringify(r.data).includes("correctIndex") && !JSON.stringify(r.data).includes("expectedAnswer"));
if (att) { console.log("     Q1:", att.shortQuestions[0].question); console.log("     MCQ1:", att.mcqs[0].question, "|", att.mcqs[0].options.join(" / ")); }
r = await call(student, "POST", "/api/ai-test/attempt/start");
ok("dobara start → wahi attempt (resume, naya segment 1)", r.data.attempt?.id === att.id && r.data.segment === 1, r.data);
r = await call(student, "POST", "/api/ai-test/attempt/progress", { attemptId: att.id, step: 3, events: [{ seg: 0, t: 1200, type: "short", index: 0 }], mcqAnswers: [0, null, null, null, null] });
ok("progress save", r.status === 200, r.data);
const chunk1 = new Uint8Array(3000).map((_, i) => i % 251), chunk2 = new Uint8Array(2000).map((_, i) => (i * 7) % 251);
r = await call(student, "POST", `/api/ai-test/attempt/chunk?attemptId=${att.id}&seg=0&seq=0`, chunk1, { headers: { "content-type": "video/webm" } });
ok("recording tukda 1 upload", r.status === 200, r.data);
r = await call(student, "POST", `/api/ai-test/attempt/chunk?attemptId=${att.id}&seg=1&seq=0`, chunk2, { headers: { "content-type": "video/webm" } });
ok("recording tukda 2 (segment 1) upload", r.status === 200, r.data);
r = await call(student, "POST", `/api/ai-test/attempt/chunk?attemptId=${att.id}&seg=5&seq=0`, chunk2, { headers: { "content-type": "video/webm" } });
ok("ghalat segment → 400", r.status === 400);
r = await call(student, "POST", "/api/ai-test/attempt/submit", { attemptId: att.id, mcqAnswers: [0, 1, 2, 3, 0], events: [{ seg: 1, t: 5000, type: "mcq", index: 0 }] });
ok("submit", r.status === 200 && r.data.score === undefined, r.data);
r = await call(student, "GET", "/api/ai-test/me");
ok("me → under_review (score student ko nahi)", r.data.state.stage === "under_review" && !JSON.stringify(r.data).includes("mcqScore"), r.data.state);

console.log("\n▶ Admin review + natija");
r = await call(admin, "GET", "/api/admin/ai-test/attempts?status=submitted");
ok("review list mein", r.data.attempts?.some((a) => a.id === att.id) && r.data.pendingReview >= 1, r.data);
r = await call(admin, "GET", `/api/admin/ai-test/attempts/${att.id}`);
const detail = r.data.attempt;
ok("detail: expected answers + correctIndex + 2 chunks + events", detail.shortQuestions[0].expectedAnswer && typeof detail.mcqs[0].correctIndex === "number" && detail.chunks.length === 2 && detail.events.length >= 2, detail?.chunks);
const expected = detail.mcqs.reduce((n, m, i) => n + ([0, 1, 2, 3, 0][i] === m.correctIndex ? 1 : 0), 0);
ok(`score khud bana (${detail.mcqScore}/${detail.mcqTotal})`, detail.mcqScore === expected && detail.mcqTotal === 5);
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

console.log("\n▶ Attempt 2 (retake) → fail → nayi fees");
s = Date.now();
r = await call(student, "POST", "/api/ai-test/attempt/start");
const att2 = r.data.attempt;
ok(`retake AI sawal (${((Date.now() - s) / 1000).toFixed(1)}s)`, r.status === 200 && att2 && att2.id !== att.id, r.data);
if (att2) {
  const overlap = att2.shortQuestions.filter((q) => att.shortQuestions.some((p) => p.question === q.question)).length;
  ok(`pichle sawal repeat nahi (${overlap} same)`, overlap <= 1);
  r = await call(student, "POST", "/api/ai-test/attempt/submit", { attemptId: att2.id, mcqAnswers: [1, 1, 1, 1, 1] });
  r = await call(admin, "POST", `/api/admin/ai-test/attempts/${att2.id}/decide`, { result: "failed", failReason: "" });
  ok("attempt 2 fail", r.status === 200);
}
r = await call(student, "GET", "/api/ai-test/me");
ok("dono moqe khatam → payment (nayi fees)", r.data.state.stage === "payment" && r.data.state.isRetake, r.data.state);
r = await call(admin, "PATCH", `/api/admin/ai-test/students/${detail.student.id}`, { action: "grantAttempt" });
r = await call(student, "GET", "/api/ai-test/me");
ok("admin 'Moqa' → phir ready", r.data.state.stage === "ready", r.data.state);
r = await call(admin, "PATCH", `/api/admin/ai-test/students/${detail.student.id}`, { retakeBlocked: true });
r = await call(student, "GET", "/api/ai-test/me");
ok("admin 'dobara band' → blocked", r.data.state.stage === "blocked", r.data.state);

console.log("\n▶ Purana record delete");
const tomorrow = new Date(Date.now() + 36 * 3600 * 1000).toISOString().slice(0, 10);
r = await call(admin, "POST", "/api/admin/ai-test/attempts/purge", { before: tomorrow, dryRun: true });
ok(`dry run: ${r.data.total} tests`, r.data.total === 2, r.data);
r = await call(admin, "POST", "/api/admin/ai-test/attempts/purge", { before: tomorrow });
ok("purge: 2 delete, 0 baqi", r.data.deleted === 2 && r.data.remaining === 0, r.data);
r = await call(student, "GET", "/api/ai-test/me");
ok("purge ke baad bhi student ka haal wahi (blocked, wajah ke saath)", r.data.state.stage === "blocked", r.data.state);

console.log("\n▶ Admin pages + cleanup");
r = await call(admin, "GET", "/admin/ai-test");
ok("/admin/ai-test page 200", r.status === 200, r.status);
r = await call(admin, "DELETE", `/api/admin/ai-test/students/${detail.student.id}`);
ok("student delete (slip file bhi)", r.status === 200, r.data);
r = await call(student, "GET", "/api/ai-test/me");
ok("delete ke baad session → 401", r.status === 401);

console.log(`\n${passed} passed, ${failed} failed — ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
process.exit(failed ? 1 : 0);
