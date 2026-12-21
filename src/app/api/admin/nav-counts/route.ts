import { NextResponse } from "next/server";
import { getFreshAdminSession, getSession, type AdminSession } from "@/lib/auth";
import { loadAdminCounts } from "@/lib/admin-alerts";

export const preferredRegion = ["sin1"];
export const dynamic = "force-dynamic";

// JWT 15 minute se purana ho to ek dafa DB se taaza (band / badla hua admin foran bahar) — requirePermission jaisa.
const FRESH_SESSION_MAX_AGE_MS = 15 * 60 * 1000;

// GET — admin nav aur tabs ke number: courses ke pending sawal, Kabiliq ki pending payments / review baqi tests.
// Sirf ginti (halki queries), har admin page 20 second baad (aur focus par) poochta hai.
export async function GET() {
  let session: AdminSession | null = await getSession();
  if (session) {
    const iat = (session as AdminSession & { iat?: number }).iat;
    if (typeof iat !== "number" || Date.now() - iat * 1000 >= FRESH_SESSION_MAX_AGE_MS) {
      session = await getFreshAdminSession();
    }
  }
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  try {
    const counts = await loadAdminCounts(session);
    return NextResponse.json(counts, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[admin nav-counts]", error);
    return NextResponse.json({ error: "Counts fail" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
