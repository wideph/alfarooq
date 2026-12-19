import { getRequestOrigin } from "@/lib/ai-test/portal-server";

export const dynamic = "force-dynamic";

// Test domain ki robots.txt (middleware "/robots.txt" → yahan). Login / dashboard /
// verify natije "noindex" header se bahar rehte hain — unhein yahan block nahi kiya
// (block karne se search engine noindex dekh hi nahi pata).
export async function GET() {
  const origin = await getRequestOrigin();
  const lines = ["User-agent: *", "Allow: /", "Disallow: /api/", "", ...(origin ? [`Sitemap: ${origin}/sitemap.xml`] : []), ""];
  return new Response(lines.join("\n"), {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
