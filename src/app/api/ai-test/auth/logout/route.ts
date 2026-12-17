import { NextResponse } from "next/server";
import { clearStudentCookie } from "@/lib/ai-test/session";

export async function POST() {
  const response = NextResponse.json({ success: true });
  clearStudentCookie(response);
  return response;
}
