import { NextResponse } from "next/server";
import type { AiTestStudent } from "@prisma/client";
import { requirePermission, type AdminPermission, type AdminSession } from "@/lib/auth";
import { getCurrentStudent } from "@/lib/ai-test/session";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function errorMessage(error: unknown, fallback = "Request fail ho gayi") {
  return error instanceof Error && error.message ? error.message : fallback;
}

// Prisma: table nahi (migration baqi) → saaf paigham.
export function isMissingTableError(error: unknown) {
  const err = error as { code?: string; message?: string } | null;
  return err?.code === "P2021" || /does not exist/i.test(err?.message || "");
}

export function serverError(error: unknown, fallback = "Request fail ho gayi") {
  if (isMissingTableError(error)) {
    return jsonError("AI Test ki database tables abhi nahi bani (migration apply karein)", 503);
  }
  console.error("[ai-test]", error);
  return jsonError(errorMessage(error, fallback), 500);
}

export async function guardAiTestAdmin(
  permission: AdminPermission
): Promise<{ session: AdminSession; denied: null } | { session: null; denied: NextResponse }> {
  try {
    return { session: await requirePermission(permission), denied: null };
  } catch (error) {
    const status = error instanceof Error && error.message === "Forbidden" ? 403 : 401;
    return { session: null, denied: jsonError("Unauthorized", status) };
  }
}

export async function guardStudent(): Promise<
  { student: AiTestStudent; denied: null } | { student: null; denied: NextResponse }
> {
  const student = await getCurrentStudent();
  if (!student) return { student: null, denied: jsonError("براہ کرم دوبارہ لاگ اِن کریں۔", 401) };
  return { student, denied: null };
}

export async function readJson<T = Record<string, unknown>>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    return {} as T;
  }
}

export { int, str } from "@/lib/ai-test/parse";
