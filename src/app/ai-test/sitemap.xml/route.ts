import { getActiveDiplomas } from "@/lib/ai-test/catalog";
import { LOCALES } from "@/lib/ai-test/i18n";
import { outlinePath } from "@/lib/ai-test/locale-path";
import { technologyOutlineKey } from "@/lib/ai-test/outlines";
import { INDEXABLE_PATHS, absoluteUrl, getSeoContext, languageAlternates } from "@/lib/ai-test/seo";

export const dynamic = "force-dynamic";

function escapeXml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Chalu shobon ke course outline pages (ek outline kai programs mein ho to ek hi dafa).
async function outlinePaths(): Promise<string[]> {
  try {
    const keys = new Set<string>();
    for (const diploma of await getActiveDiplomas()) {
      for (const tech of diploma.technologies) {
        const key = technologyOutlineKey(tech);
        if (key) keys.add(key);
      }
    }
    return [...keys].sort().map(outlinePath);
  } catch {
    return [];
  }
}

// Test domain ka sitemap: index hone wale pages + course outlines × teen zabanen, hreflang ke saath.
export async function GET() {
  const context = await getSeoContext();
  const entries: string[] = [];
  for (const path of [...INDEXABLE_PATHS, ...(await outlinePaths())]) {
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
          `    <priority>${path === "/" ? "1.0" : path.startsWith("/outline/") ? "0.5" : "0.6"}</priority>`,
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
