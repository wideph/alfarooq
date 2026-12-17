import { NextResponse } from "next/server";
import { getCachedTestDomain } from "@/lib/ai-test/settings";

// Middleware is se AI Test portal ka domain parhta hai. CDN cache (60s) +
// data cache (tag "ai-test-host", settings save par foran naya).
export async function GET() {
  const testDomain = await getCachedTestDomain();
  return NextResponse.json(
    { testDomain },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
  );
}
