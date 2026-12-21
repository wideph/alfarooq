import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { JWT_ALGORITHMS, jwtSecretBytes } from "@/lib/jwt-secret";

export const ADMIN_PERMISSIONS = [
  "settings:read",
  "settings:write",
  "courses:read",
  "courses:write",
  "samples:read",
  "samples:write",
  "qa:read",
  "qa:write",
  "userQuestions:read",
  "userQuestions:write",
  "visitors:read",
  "visitors:write",
  "botTraining:read",
  "botTraining:write",
  "botChats:read",
  "botChats:write",
  "admins:read",
  "admins:write",
  // Kabiliq Test module (docs/ai-test-module/00_PLAN.md, 02_KABILIQ_UPGRADE.md)
  "aiTest:read",
  "aiTest:write",
  // Office module (docs/office-module/02_ARCHITECTURE.md §2)
  "office:cases:read",
  "office:cases:write",
  "office:payments:submit",
  "office:payments:verify",
  "office:attestation:write",
  "office:ledger:read",
  "office:ledger:write",
  "office:expenses:write",
  "office:finance:read",
  "office:setup:write",
  // Office wave 2 (docs/office-module/06_NEW_REQUIREMENTS.md §N4/N9)
  "office:cases:read-all",
  "office:filing:write",
  "office:printing:write",
  "office:attestation-dept:write",
  "office:courier:write",
  "office:remarks:write",
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

export const OFFICE_PERMISSIONS = ADMIN_PERMISSIONS.filter((permission) =>
  permission.startsWith("office:")
) as AdminPermission[];

const LEGACY_PERMISSION_MAP: Record<string, AdminPermission[]> = {
  manageSettings: ["settings:read", "settings:write"],
  manageCourses: ["courses:read", "courses:write"],
  manageContent: [
    "samples:read",
    "samples:write",
    "qa:read",
    "qa:write",
    "userQuestions:read",
    "userQuestions:write",
  ],
  manageVisitors: ["visitors:read", "visitors:write"],
  manageBot: [
    "botTraining:read",
    "botTraining:write",
    "botChats:read",
    "botChats:write",
  ],
  manageAdmins: ["admins:read", "admins:write"],
};

export interface AdminSession {
  adminId: string;
  email: string;
  name: string;
  role?: string;
  permissions?: AdminPermission[];
  // Office module: set only for role "booking_office" (scopes case visibility).
  bookingOfficeId?: string | null;
}

export function parsePermissions(value: string | null | undefined): AdminPermission[] {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    const permissions = parsed.flatMap((item) => {
      if (ADMIN_PERMISSIONS.includes(item as AdminPermission)) {
        return [item as AdminPermission];
      }
      return LEGACY_PERMISSION_MAP[String(item)] || [];
    });
    return [...new Set(permissions)];
  } catch {
    return [];
  }
}

export function hasPermission(
  session: AdminSession | null,
  permission: AdminPermission
): boolean {
  if (!session) return false;
  if (session.role === "admin") return true;
  if (session.permissions?.includes(permission)) return true;

  if (permission.endsWith(":read")) {
    const writePermission = permission.replace(":read", ":write") as AdminPermission;
    return Boolean(session.permissions?.includes(writePermission));
  }

  return false;
}

export function hasAnyPermission(
  session: AdminSession | null,
  permissions: AdminPermission[]
): boolean {
  return permissions.some((permission) => hasPermission(session, permission));
}

export async function createSession(payload: AdminSession): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(jwtSecretBytes());
}

// Shared cookie options so login + sliding refresh always set the exact
// same admin_session cookie (W13.1).
export const SESSION_COOKIE_NAME = "admin_session";

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 60 * 60 * 24 * 7,
  path: "/",
} as const;

// Sliding JWT refresh: re-issue a fresh token (new iat, same claims) so an
// active user keeps hitting the zero-DB fast path in requirePermission.
export async function refreshSessionCookie(
  response: NextResponse,
  session: AdminSession
): Promise<void> {
  // Strip JWT claims (iat/exp) that may ride along on a decoded session.
  const { adminId, email, name, role, permissions, bookingOfficeId } = session;
  const token = await createSession({
    adminId,
    email,
    name,
    role,
    permissions,
    bookingOfficeId,
  });
  response.cookies.set(SESSION_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
}

export async function verifySession(token: string): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, jwtSecretBytes(), { algorithms: JWT_ALGORITHMS });
    return payload as unknown as AdminSession;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;
  if (!token) return null;
  return verifySession(token);
}

export async function requireAdmin(): Promise<AdminSession> {
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthorized");
  }
  return session;
}

// JWTs older than this fall back to a fresh DB check so revoked/deactivated
// admins are kicked out within 15 minutes without paying a DB round trip on
// every API call (DB is cross-region from Vercel, ~200ms+ per query).
const FRESH_SESSION_MAX_AGE_MS = 15 * 60 * 1000;

export async function requirePermission(
  permission: AdminPermission
): Promise<AdminSession> {
  // Fast path: validate straight from the signed JWT (no DB query).
  // The login route embeds role, permissions and bookingOfficeId in the token.
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthorized");
  }

  const iat = (session as AdminSession & { iat?: number }).iat;
  const isFresh =
    typeof iat === "number" &&
    Date.now() - iat * 1000 < FRESH_SESSION_MAX_AGE_MS;

  if (isFresh) {
    if (!hasPermission(session, permission)) {
      throw new Error("Forbidden");
    }
    return session;
  }

  // Stale token (or missing iat): re-check the admin row once so a
  // deactivated/revoked account is rejected instead of riding the JWT.
  const freshSession = await getFreshAdminSession();
  if (!freshSession) {
    throw new Error("Unauthorized");
  }
  if (!hasPermission(freshSession, permission)) {
    throw new Error("Forbidden");
  }
  return freshSession;
}

export async function getFreshAdminSession(): Promise<AdminSession | null> {
  const session = await getSession();
  if (!session) return null;

  const admin = await prisma.admin.findUnique({
    where: { id: session.adminId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      permissions: true,
      isActive: true,
      bookingOfficeId: true,
    },
  });

  if (!admin?.isActive) return null;

  return {
    adminId: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
    permissions: parsePermissions(admin.permissions),
    bookingOfficeId: admin.bookingOfficeId,
  };
}
