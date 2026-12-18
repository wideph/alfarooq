import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getLevel, parseLevel } from "@/lib/ai-test/levels";
import { guardStudent, jsonError, readJson, serverError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];

// Student apni qabiliyat ka level chunta / badalta hai — test se pehle ya fail
// ke baad. Jari test, review ya pass ke baad nahi.
export async function POST(request: Request) {
  try {
    const { student, denied } = await guardStudent();
    if (denied) return denied;
    const level = parseLevel((await readJson(request)).level);
    if (!level) return jsonError("اپنی قابلیت کا لیول منتخب کریں۔");
    if (!(await getLevel(level)).isActive) return jsonError("یہ لیول دستیاب نہیں، دوسرا لیول منتخب کریں۔");
    if (student.resultStatus === "passed") return jsonError("آپ ٹیسٹ پاس کر چکے ہیں، اب لیول تبدیل نہیں ہو سکتا۔", 409);
    if (student.resultStatus === "pending") return jsonError("آپ کا ٹیسٹ جائزے میں ہے — نتیجہ آنے تک لیول تبدیل نہیں ہو سکتا۔", 409);

    const running = await prisma.aiTestAttempt.findFirst({
      where: { studentId: student.id, status: "in_progress" },
      select: { id: true },
    });
    if (running) return jsonError("ٹیسٹ جاری ہے — اس دوران لیول تبدیل نہیں ہو سکتا۔", 409);

    await prisma.aiTestStudent.update({ where: { id: student.id }, data: { level } });
    return NextResponse.json({ success: true, level });
  } catch (error) {
    return serverError(error);
  }
}
