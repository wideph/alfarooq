import { LOCALES } from "@/lib/ai-test/i18n";
import { INDEXABLE_PATHS, absoluteUrl, getSeoContext, languageAlternates } from "@/lib/ai-test/seo";

export const dynamic = "force-dynamic";

function escapeXml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Test domain ka sitemap: index hone wale pages × teen zabanen, hreflang ke saath.
export async function GET() {
  const context = await getSeoContext();
  const entries: string[] = [];
  for (const path of INDEXABLE_PATHS) {
    const alternates = Object.entries(languageAlternates(context, path))
      .map(([lang, href]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escapeXml(href)}"/>`)
      .join("\n");
    for (const locale of LOCALES) {
      entries.push(
        [
          "  <url>",
          `    <loc>${escapeXml(absoluteUrl(context, locale, path))}</loc>`,
          alternates,
          `    <changefreq>${path === "/" ? "weekly" : "monthly"}</changefreq>`,
          `    <priority>${path === "/" ? "1.0" : "0.6"}</priority>`,
          "  </url>",
        ].join("\n")
      );
    }
  }
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");
  return new Response(xml, {
    headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
