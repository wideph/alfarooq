import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, parsePermissions, SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS } from "@/lib/auth";
import { ensureAdminFromEnv } from "@/lib/ensure-admin";
import { clearAttempts, clientIp, rateLimitWait, recordAttempt, releaseAttempt, retryMinutes } from "@/lib/rate-limit";

export const preferredRegion = ["sin1"];

// Password andaze se aazmane (brute force) ki hadd: ek email par 6, ek IP se 20 ghalat koshishen — 15 minute mein.
const WINDOW_MS = 15 * 60 * 1000;
// Email na mile tab bhi bcrypt jitni der — jawab ke waqt se admin ka email pehchana na ja sake.
let dummyHash: string | null = null;
function timingHash() {
  dummyHash ||= bcrypt.hashSync("alfarooq-timing-guard", 10);
  return dummyHash;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as { email?: unknown; password?: unknown };
    const email = typeof body.email === "string" ? body.email.trim().slice(0, 200) : "";
    const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email aur password zaroori hain" },
        { status: 400 }
      );
    }

    const keys = { email: `admin-login:email:${email.toLowerCase()}`, ip: `admin-login:ip:${clientIp(request)}` };
    const wait = rateLimitWait([
      { key: keys.email, limit: 6 },
      { key: keys.ip, limit: 20 },
    ]);
    if (wait) {
      return NextResponse.json(
        { error: `Bohat zyada ghalat koshishen — ${retryMinutes(wait)} minute baad dobara koshish karein` },
        { status: 429, headers: { "Retry-After": String(wait) } }
      );
    }
    // Foran gino (await se pehle) — ek saath bheji gayi saikron koshishen sab hadd ke andar na guzren. Sahih nikla to wapas.
    recordAttempt([keys.email, keys.ip], WINDOW_MS);

    const envEmail = process.env.ADMIN_EMAIL?.trim();
    if (envEmail && email === envEmail) {
      await ensureAdminFromEnv();
    }

    const admin = await prisma.admin.findUnique({ where: { email } });
    const valid = await bcrypt.compare(password, admin ? admin.password : timingHash());

    if (!admin || !admin.isActive || !valid) {
      return NextResponse.json(
        { error: "Galat email ya password" },
        { status: 401 }
      );
    }
    clearAttempts([keys.email]);
    releaseAttempt([keys.ip]);

    const token = await createSession({
      adminId: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      permissions: parsePermissions(admin.permissions),
      bookingOfficeId: admin.bookingOfficeId,
    });

    await prisma.admin.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    const response = NextResponse.json({
      success: true,
      admin: {
        name: admin.name,
        email: admin.email,
        role: admin.role,
        permissions: parsePermissions(admin.permissions),
        bookingOfficeId: admin.bookingOfficeId,
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);

    return response;
  } catch {
    return NextResponse.json({ error: "Login fail ho gaya" }, { status: 500 });
  }
}
