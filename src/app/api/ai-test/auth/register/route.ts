import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  MIN_PASSWORD_LENGTH,
  isValidEmail,
  normalizeEmail,
  setStudentCookie,
} from "@/lib/ai-test/session";
import { jsonError, readJson, studentServerError, str } from "@/lib/ai-test/http";
import { getServerDict } from "@/lib/ai-test/i18n-server";
import { isLocale } from "@/lib/ai-test/i18n";
import { getLevel, parseLevel } from "@/lib/ai-test/levels";
import { cleanName, isLatinName, isNativeName } from "@/lib/ai-test/names";
import { clientIp, rateLimitWait, recordAttempt, retryMinutes } from "@/lib/rate-limit";

// Ek IP se ek ghante mein 40 koshishen (jaali accounts / "email registered hai?" ki talash na ho sake). Mobile
// companiyan / college lab kai logon ko ek hi IP deti hain — is liye hadd itni khuli.
const REGISTER_WINDOW_MS = 60 * 60 * 1000;

export const preferredRegion = ["sin1"];

export async function POST(request: Request) {
  const { t } = await getServerDict();
  try {
    const ipKey = `kq-register:ip:${clientIp(request)}`;
    const wait = rateLimitWait([{ key: ipKey, limit: 40 }]);
    if (wait) return NextResponse.json({ error: t.err.tooMany(retryMinutes(wait)) }, { status: 429, headers: { "Retry-After": String(wait) } });
    recordAttempt([ipKey], REGISTER_WINDOW_MS);
    const body = await readJson(request);
    const name = cleanName(body.name);
    const fatherName = cleanName(body.fatherName);
    const nameNative = cleanName(body.nameNative);
    const fatherNameNative = cleanName(body.fatherNameNative);
    const diplomaTypeId = str(body.diplomaTypeId, 60);
    const technologyId = str(body.technologyId, 60);
    const level = parseLevel(body.level);
    const testLanguage = body.testLanguage;
    const email = normalizeEmail(body.email);
    const password = String(body.password ?? "");

    if (name.length < 2) return jsonError(t.err.name);
    if (!isLatinName(name)) return jsonError(t.err.nameLatin);
    if (fatherName.length < 2) return jsonError(t.err.father);
    if (!isLatinName(fatherName)) return jsonError(t.err.fatherLatin);
    if (!isNativeName(nameNative) || !isNativeName(fatherNameNative)) return jsonError(t.err.nativeScript);
    if (!level) return jsonError(t.err.level);
    if (!isLocale(testLanguage)) return jsonError(t.err.language);
    if (!body.disclaimerAccepted) return jsonError(t.err.confirmDetails);
    if (!isValidEmail(email)) return jsonError(t.err.email);
    if (password.length < MIN_PASSWORD_LENGTH) return jsonError(t.err.passwordShort(MIN_PASSWORD_LENGTH));
    if (password.length > 100) return jsonError(t.err.passwordLong);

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
      return jsonError(t.err.diplomaTech);
    }

    if (!(await getLevel(level)).isActive) return jsonError(t.err.levelUnavailable);

    const existing = await prisma.aiTestStudent.findUnique({ where: { email }, select: { id: true } });
    if (existing) return jsonError(t.err.emailTaken, 409);

    const student = await prisma.aiTestStudent.create({
      data: {
        email,
        passwordHash: await bcrypt.hash(password, 10),
        name,
        fatherName,
        nameNative,
        fatherNameNative,
        testLanguage,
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
    if (err?.code === "P2002") return jsonError(t.err.emailTaken, 409);
    return studentServerError(error);
  }
}
