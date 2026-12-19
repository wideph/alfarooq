import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { normalizeEmail, setStudentCookie } from "@/lib/ai-test/session";
import { jsonError, readJson, studentServerError } from "@/lib/ai-test/http";
import { getServerDict } from "@/lib/ai-test/i18n-server";

export const preferredRegion = ["sin1"];

export async function POST(request: Request) {
  try {
    const { t } = await getServerDict();
    const body = await readJson(request);
    const email = normalizeEmail(body.email);
    const password = String(body.password ?? "");
    if (!email || !password) return jsonError(t.err.loginMissing);

    const student = await prisma.aiTestStudent.findUnique({ where: { email } });
    const valid = student ? await bcrypt.compare(password, student.passwordHash) : false;
    if (!student || !valid) return jsonError(t.err.loginWrong, 401);
    if (!student.isActive) return jsonError(t.err.accountClosed, 403);

    await prisma.aiTestStudent.update({ where: { id: student.id }, data: { lastLoginAt: new Date() } });
    const response = NextResponse.json({ success: true });
    await setStudentCookie(response, student.id);
    return response;
  } catch (error) {
    return studentServerError(error);
  }
}
