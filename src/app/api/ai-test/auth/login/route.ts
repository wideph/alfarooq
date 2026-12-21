import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { normalizeEmail, setStudentCookie } from "@/lib/ai-test/session";
import { jsonError, readJson, studentServerError } from "@/lib/ai-test/http";
import { getServerDict } from "@/lib/ai-test/i18n-server";
import { clearAttempts, clientIp, rateLimitWait, recordAttempt, releaseAttempt, retryMinutes } from "@/lib/rate-limit";

// Ghalat koshishon ki hadd: ek email par 8, ek IP se 60 — 15 minute mein (mobile companiyan kai logon ko ek hi IP
// deti hain, is liye IP ki hadd khuli).
const WINDOW_MS = 15 * 60 * 1000;
// Email na mile tab bhi utni hi der (bcrypt) — jawab ke waqt se pata na chale ke email registered hai ya nahi.
let dummyHash: string | null = null;
function timingHash() {
  dummyHash ||= bcrypt.hashSync("kabiliq-timing-guard", 10);
  return dummyHash;
}

export const preferredRegion = ["sin1"];

export async function POST(request: Request) {
  try {
    const { t } = await getServerDict();
    const body = await readJson(request);
    const email = normalizeEmail(body.email);
    const password = String(body.password ?? "");
    if (!email || !password) return jsonError(t.err.loginMissing);
    // Lambi email / password: hadd ki memory mein bari chabiyan na banen.
    if (password.length > 200 || email.length > 160) return jsonError(t.err.loginWrong, 401);

    const keys = { email: `kq-login:email:${email}`, ip: `kq-login:ip:${clientIp(request)}` };
    const wait = rateLimitWait([
      { key: keys.email, limit: 8 },
      { key: keys.ip, limit: 60 },
    ]);
    if (wait) return NextResponse.json({ error: t.err.tooMany(retryMinutes(wait)) }, { status: 429, headers: { "Retry-After": String(wait) } });
    // Foran gino (await se pehle) — ek saath bheji gayi saikron koshishen sab hadd ke andar na guzren. Sahih nikla to wapas.
    recordAttempt([keys.email, keys.ip], WINDOW_MS);

    const student = await prisma.aiTestStudent.findUnique({ where: { email } });
    const valid = await bcrypt.compare(password, student ? student.passwordHash : timingHash());
    if (!student || !valid) return jsonError(t.err.loginWrong, 401);
    clearAttempts([keys.email]);
    releaseAttempt([keys.ip]);
    if (!student.isActive) return jsonError(t.err.accountClosed, 403);

    await prisma.aiTestStudent.update({ where: { id: student.id }, data: { lastLoginAt: new Date() } });
    const response = NextResponse.json({ success: true });
    await setStudentCookie(response, student.id);
    return response;
  } catch (error) {
    return studentServerError(error);
  }
}
