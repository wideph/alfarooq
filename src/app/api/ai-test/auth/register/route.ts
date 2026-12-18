import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  MIN_PASSWORD_LENGTH,
  isValidEmail,
  normalizeEmail,
  setStudentCookie,
} from "@/lib/ai-test/session";
import { jsonError, readJson, serverError, str } from "@/lib/ai-test/http";
import { getLevel, parseLevel } from "@/lib/ai-test/levels";

export const preferredRegion = ["sin1"];

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const name = str(body.name, 80);
    const fatherName = str(body.fatherName, 80);
    const diplomaTypeId = str(body.diplomaTypeId, 60);
    const technologyId = str(body.technologyId, 60);
    const level = parseLevel(body.level);
    const email = normalizeEmail(body.email);
    const password = String(body.password ?? "");

    if (name.length < 2) return jsonError("اپنا پورا نام لکھیں۔");
    if (fatherName.length < 2) return jsonError("والد کا پورا نام لکھیں۔");
    if (!level) return jsonError("اپنی قابلیت کا لیول منتخب کریں۔");
    if (!body.disclaimerAccepted) return jsonError("نام اور والد کا نام چیک کر کے تصدیق والا خانہ منتخب کریں۔");
    if (!isValidEmail(email)) return jsonError("درست ای میل ایڈریس لکھیں۔");
    if (password.length < MIN_PASSWORD_LENGTH) {
      return jsonError(`پاس ورڈ کم از کم ${MIN_PASSWORD_LENGTH} حروف کا ہونا چاہیے۔`);
    }
    if (password.length > 100) return jsonError("پاس ورڈ بہت لمبا ہے۔");

    const technology = await prisma.aiTestTechnology.findUnique({
      where: { id: technologyId },
      include: { diplomaType: true },
    });
    if (
      !technology ||
      !technology.isActive ||
      technology.diplomaTypeId !== diplomaTypeId ||
      !technology.diplomaType.isActive
    ) {
      return jsonError("ڈپلومہ کی قسم اور ٹیکنالوجی دوبارہ منتخب کریں۔");
    }

    if (!(await getLevel(level)).isActive) return jsonError("یہ لیول دستیاب نہیں، دوسرا لیول منتخب کریں۔");

    const existing = await prisma.aiTestStudent.findUnique({ where: { email }, select: { id: true } });
    if (existing) return jsonError("یہ ای میل پہلے سے رجسٹرڈ ہے۔ اسی ای میل سے لاگ اِن کریں۔", 409);

    const student = await prisma.aiTestStudent.create({
      data: {
        email,
        passwordHash: await bcrypt.hash(password, 10),
        name,
        fatherName,
        diplomaTypeId: technology.diplomaTypeId,
        technologyId: technology.id,
        diplomaTypeName: technology.diplomaType.name,
        technologyName: technology.name,
        level,
        lastLoginAt: new Date(),
      },
    });

    const response = NextResponse.json({ success: true });
    await setStudentCookie(response, student.id);
    return response;
  } catch (error) {
    const err = error as { code?: string };
    if (err?.code === "P2002") return jsonError("یہ ای میل پہلے سے رجسٹرڈ ہے۔ اسی ای میل سے لاگ اِن کریں۔", 409);
    return serverError(error);
  }
}
