import { NextResponse } from "next/server";
import { getActiveDiplomas } from "@/lib/ai-test/catalog";
import { pickName, readI18n, readProgramField } from "@/lib/ai-test/content";
import { DEFAULT_LOCALE, isLocale } from "@/lib/ai-test/i18n";

export const preferredRegion = ["sin1"];

// "Apna shoba talash karein" ke liye tamam chalu programs + technologies (sirf naam — koi zaati data nahi).
// Zaban address mein (?lang=ur) taake CDN har zaban ka jawab alag rakhe. Chhota jawab: har technology
// ek satar [id, naam, English naam (agar mukhtalif ho), program ka number].
export async function GET(request: Request) {
  const lang = new URL(request.url).searchParams.get("lang") || "";
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  try {
    const diplomas = await getActiveDiplomas();
    const english = (name: string, i18n: unknown) => readI18n(i18n).en?.name || name;
    const programs = diplomas.map((diploma) => {
      const name = pickName(diploma.name, diploma.i18n, locale);
      const en = english(diploma.name, diploma.i18n);
      return { id: diploma.id, name, en: en === name ? "" : en, medical: readProgramField(diploma.i18n) === "medical" };
    });
    const trades = diplomas.flatMap((diploma, index) =>
      diploma.technologies.map((technology) => {
        const name = pickName(technology.name, technology.i18n, locale);
        const en = english(technology.name, technology.i18n);
        return [technology.id, name, en === name ? "" : en, index] as const;
      })
    );
    return NextResponse.json(
      { programs, trades },
      { headers: { "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=3600" } }
    );
  } catch {
    return NextResponse.json({ programs: [], trades: [] }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
