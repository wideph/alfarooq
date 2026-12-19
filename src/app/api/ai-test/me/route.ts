import { NextResponse } from "next/server";
import { loadStudentDashboard } from "@/lib/ai-test/dashboard";
import { guardStudent, studentServerError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { student, denied } = await guardStudent();
    if (denied) return denied;
    return NextResponse.json(await loadStudentDashboard(student));
  } catch (error) {
    return studentServerError(error);
  }
}
