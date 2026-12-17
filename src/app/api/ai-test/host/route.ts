import { NextResponse } from "next/server";
import { getCachedTestDomain } from "@/lib/ai-test/settings";

// Middleware is se AI Test portal ka domain parhta hai. CDN cache chhota (15s +
// 30s purana) taa ke naya domain jaldi lage; data cache (tag "ai-test-host",
// settings save par foran naya) DB ko bachata hai.
export async function GET() {
  const testDomain = await getCachedTestDomain();
  return NextResponse.json(
    { testDomain },
    { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" } }
  );
}
