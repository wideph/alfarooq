import { NextResponse } from "next/server";
import type { AiTestStudent } from "@prisma/client";
import { requirePermission, type AdminPermission, type AdminSession } from "@/lib/auth";
import { getCurrentStudent } from "@/lib/ai-test/session";
import { getServerDict } from "@/lib/ai-test/i18n-server";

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
    return jsonError("Kabiliq Test ki database tables abhi nahi bani (migration apply karein)", 503);
  }
  console.error("[kabiliq-test]", error);
  return jsonError(errorMessage(error, fallback), 500);
}

// Student ke APIs: andar ka error (Prisma / server) kabhi student ko nahi — us ki zaban mein saaf paigham.
export async function studentServerError(error: unknown) {
  const { t } = await getServerDict();
  if (isMissingTableError(error)) return jsonError(t.err.setup, 503);
  console.error("[kabiliq-test]", error);
  return jsonError(t.err.generic, 500);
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
  if (!student) return { student: null, denied: jsonError((await getServerDict()).t.err.relogin, 401) };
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
