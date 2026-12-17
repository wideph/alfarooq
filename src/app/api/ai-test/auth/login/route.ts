import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { normalizeEmail, setStudentCookie } from "@/lib/ai-test/session";
import { jsonError, readJson, serverError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const email = normalizeEmail(body.email);
    const password = String(body.password ?? "");
    if (!email || !password) return jsonError("ای میل اور پاس ورڈ دونوں لکھیں۔");

    const student = await prisma.aiTestStudent.findUnique({ where: { email } });
    const valid = student ? await bcrypt.compare(password, student.passwordHash) : false;
    if (!student || !valid) return jsonError("ای میل یا پاس ورڈ غلط ہے۔", 401);
    if (!student.isActive) return jsonError("آپ کا اکاؤنٹ بند کر دیا گیا ہے۔ ادارے سے رابطہ کریں۔", 403);

    await prisma.aiTestStudent.update({ where: { id: student.id }, data: { lastLoginAt: new Date() } });
    const response = NextResponse.json({ success: true });
    await setStudentCookie(response, student.id);
    return response;
  } catch (error) {
    return serverError(error);
  }
}
