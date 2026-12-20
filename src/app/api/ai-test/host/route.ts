import { NextResponse } from "next/server";
import { getCachedTestDomain } from "@/lib/ai-test/settings";

// Middleware is se Kabiliq portal ka domain parhta hai. CDN: 30s taaza, phir 10 minute tak
// purana jawab foran + peeche se naya (naya domain ~1 minute mein lagta hai). Lamba "purana"
// is liye ke kam traffic wale ilaqe (misal Google ka crawler) ko function ke jagne ka intezar
// na karna pare — der hone par test domain par main website dikh jati thi. Data cache
// (tag "ai-test-host", settings save par foran naya) DB ko bachata hai.
export async function GET() {
  const testDomain = await getCachedTestDomain();
  return NextResponse.json(
    { testDomain },
    { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=600" } }
  );
}
