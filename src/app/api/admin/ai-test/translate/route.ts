import { NextResponse } from "next/server";
import { callBotJson } from "@/lib/bot-ai";
import { fetchPrivateSiteSettingsFromDb } from "@/lib/get-site-settings";
import { aiKeyProblem } from "@/lib/ai-test/questions";
import { isLocale, type Locale } from "@/lib/ai-test/i18n";
import { guardAiTestAdmin, jsonError, readJson, serverError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];
export const maxDuration = 60;

const MAX_FIELDS = 12;
const MAX_TOTAL = 8000;

const LANGUAGE_NAMES: Record<Locale, string> = {
  ur: "Urdu (in Urdu script, natural and formal, as used in Pakistani official documents)",
  en: "English (clear, formal, international)",
  ar: "Arabic (Modern Standard Arabic, formal)",
};

// Admin form ka "Auto-translate": diye gaye texts (aam tor par Urdu) → baqi
// zabanein. Sirf mashwara — admin dekh kar save karta hai (kuch save nahi hota).
// Body: { texts: { field: "..." }, targets: ["en", "ar"] }
export async function POST(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const rawTexts = body.texts && typeof body.texts === "object" ? (body.texts as Record<string, unknown>) : {};
    const texts: Record<string, string> = {};
    let total = 0;
    for (const [key, value] of Object.entries(rawTexts).slice(0, MAX_FIELDS)) {
      if (!/^[a-zA-Z][a-zA-Z0-9_]{0,40}$/.test(key) || typeof value !== "string") continue;
      const text = value.trim();
      if (!text) continue;
      total += text.length;
      texts[key] = text;
    }
    if (Object.keys(texts).length === 0) return jsonError("Tarjume ke liye pehle asal text likhein");
    if (total > MAX_TOTAL) return jsonError("Text bohat lamba hai — hisson mein tarjuma karein");
    const targets = (Array.isArray(body.targets) ? body.targets : ["en", "ar"]).filter(isLocale);
    if (targets.length === 0) return jsonError("Zaban chunein");

    const settings = await fetchPrivateSiteSettingsFromDb();
    const problem = aiKeyProblem(settings);
    if (problem) return jsonError(problem);

    const system = [
      "You are a professional translator for Kabiliq, an international skills-certification test portal",
      "for technical and vocational students (Pakistan and the Gulf).",
      "Translate faithfully and formally. Keep meaning, numbers, amounts, e-mail addresses, web addresses,",
      "brand names (Kabiliq), abbreviations (DAE, PBTE, TEVTA, NAVTTC) and technical terms (AutoCAD, PLC) unchanged.",
      "Never add explanations. Reply with exactly one JSON object and nothing else.",
    ].join(" ");
    const user = [
      `Translate every value of this JSON object into: ${targets.map((locale) => `"${locale}" = ${LANGUAGE_NAMES[locale]}`).join("; ")}.`,
      `Reply as {${targets.map((locale) => `"${locale}": { same keys }`).join(", ")}}.`,
      "",
      JSON.stringify(texts),
    ].join("\n");

    const raw = await callBotJson(settings, system, user, `{"${targets[0]}"`, 4000, 50_000, { noThinking: true });
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start === -1 || end <= start) return jsonError("AI ka jawab samajh nahi aaya — dobara koshish karein", 502);
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>;
    } catch {
      return jsonError("AI ka jawab samajh nahi aaya — dobara koshish karein", 502);
    }

    const result: Partial<Record<Locale, Record<string, string>>> = {};
    for (const locale of targets) {
      const entry = parsed[locale];
      if (!entry || typeof entry !== "object") continue;
      const clean: Record<string, string> = {};
      for (const key of Object.keys(texts)) {
        const value = (entry as Record<string, unknown>)[key];
        if (typeof value === "string" && value.trim()) clean[key] = value.trim().slice(0, 5000);
      }
      result[locale] = clean;
    }
    if (Object.keys(result).length === 0) return jsonError("AI ne tarjuma nahi diya — dobara koshish karein", 502);
    return NextResponse.json({ translations: result });
  } catch (error) {
    if (error instanceof Error && /timeout|abort/i.test(error.message)) {
      return jsonError("AI ne waqt par jawab nahi diya — dobara koshish karein", 504);
    }
    return serverError(error);
  }
}
