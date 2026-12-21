import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { AiTestStudent } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { JWT_ALGORITHMS, jwtSecretBytes } from "@/lib/jwt-secret";

// Student (AI test) session — admin session se bilkul alag: alag cookie aur
// alag secret, taake ek ka token doosre ki jagah kabhi kaam na kare.
const STUDENT_SECRET_SUFFIX = "::ai-test-student";

export const STUDENT_COOKIE_NAME = "ai_test_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: MAX_AGE_SECONDS,
  path: "/",
} as const;

type StudentTokenPayload = { sid: string; typ: "ai-test-student" };

export async function createStudentToken(studentId: string): Promise<string> {
  return new SignJWT({ sid: studentId, typ: "ai-test-student" } satisfies StudentTokenPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(jwtSecretBytes(STUDENT_SECRET_SUFFIX));
}

export async function setStudentCookie(response: NextResponse, studentId: string) {
  response.cookies.set(STUDENT_COOKIE_NAME, await createStudentToken(studentId), COOKIE_OPTIONS);
}

export function clearStudentCookie(response: NextResponse) {
  response.cookies.set(STUDENT_COOKIE_NAME, "", { ...COOKIE_OPTIONS, maxAge: 0 });
}

export async function verifyStudentToken(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, jwtSecretBytes(STUDENT_SECRET_SUFFIX), { algorithms: JWT_ALGORITHMS });
    if (payload.typ !== "ai-test-student" || typeof payload.sid !== "string") return null;
    return payload.sid;
  } catch {
    return null;
  }
}

export async function getStudentIdFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  return verifyStudentToken(cookieStore.get(STUDENT_COOKIE_NAME)?.value);
}

// Login hua student (active). Na ho to null.
export async function getCurrentStudent(): Promise<AiTestStudent | null> {
  const studentId = await getStudentIdFromCookies();
  if (!studentId) return null;
  const student = await prisma.aiTestStudent.findUnique({ where: { id: studentId } });
  if (!student || !student.isActive) return null;
  return student;
}

export function normalizeEmail(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

export const MIN_PASSWORD_LENGTH = 6;
