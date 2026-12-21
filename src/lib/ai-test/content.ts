import { LOCALES, type Locale } from "@/lib/ai-test/i18n";

// Admin ka likha mawaad teen zabanon mein. Asal column (hidayat, settings texts,
// levels) Urdu hai; tarjume `i18n` JSON column mein:
//   { "en": { "text": "..." }, "ar": { "text": "..." } }
// Diploma / technology ka asal naam kisi bhi zaban mein ho sakta hai; `i18n` mein
// teeno ka ikhtiyari naam.

export type I18nFields = Partial<Record<string, string>>;
export type I18nMap = Partial<Record<Locale, I18nFields>>;

const MAX_FIELD = 5000;

// DB / request se aaya JSON saaf karna: sirf ur / en / ar, sirf string fields.
export function readI18n(value: unknown, fields?: readonly string[]): I18nMap {
  const result: I18nMap = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return result;
  for (const locale of LOCALES) {
    const entry = (value as Record<string, unknown>)[locale];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const clean: I18nFields = {};
    for (const [key, raw] of Object.entries(entry as Record<string, unknown>)) {
      if (fields && !fields.includes(key)) continue;
      if (typeof raw !== "string") continue;
      const text = raw.trim().slice(0, MAX_FIELD);
      if (text) clean[key] = text;
    }
    if (Object.keys(clean).length > 0) result[locale] = clean;
  }
  return result;
}

// Admin form se: { en: { text }, ar: { text } } — khali field hata kar.
export function mergeI18n(current: unknown, incoming: unknown, fields: readonly string[]): I18nMap {
  const base = readI18n(current, fields);
  if (!incoming || typeof incoming !== "object") return base;
  const next: I18nMap = { ...base };
  for (const locale of LOCALES) {
    const entry = (incoming as Record<string, unknown>)[locale];
    if (!entry || typeof entry !== "object") continue;
    const merged: I18nFields = { ...(next[locale] || {}) };
    for (const field of fields) {
      const raw = (entry as Record<string, unknown>)[field];
      if (raw === undefined) continue;
      const text = typeof raw === "string" ? raw.trim().slice(0, MAX_FIELD) : "";
      if (text) merged[field] = text;
      else delete merged[field];
    }
    if (Object.keys(merged).length > 0) next[locale] = merged;
    else delete next[locale];
  }
  return next;
}

export type LocalizedDefaults = Partial<Record<Locale, string>>;

// Urdu asal text wala mawaad (hidayat / settings / levels):
// 1) is zaban ka tarjuma, 2) Urdu par asal text, 3) asal khali ya default jaisa
// ho to is zaban ka built-in default, 4) warna asal (tarjuma nahi hua) text.
export function pickText(
  base: string,
  i18n: unknown,
  locale: Locale,
  field: string,
  defaults?: LocalizedDefaults
): string {
  const translated = readI18n(i18n)[locale]?.[field];
  if (translated) return translated;
  const original = (base || "").trim();
  if (locale === "ur") return original || defaults?.ur || "";
  if (!original || (defaults?.ur && original === defaults.ur.trim())) return defaults?.[locale] || original;
  return original;
}

// Diploma / technology naam: zaban ka naam, warna asal.
export function pickName(base: string, i18n: unknown, locale: Locale): string {
  return readI18n(i18n)[locale]?.name || base;
}

// Technology ke `i18n` mein har zaban ke do khaane: naam aur (ikhtiyari) zeli group — board ki taqseem, misal
// DAE → "Civil and Construction": { en: { name, group }, ur: { name, group }, ar: { name, group } }.
// Admin ke naam badalne par group mehfooz rehta hai (routes isi fehrist se mergeI18n karte hain).
export const TECHNOLOGY_I18N_FIELDS = ["name", "group"] as const;

// Zeli group ka naam: is zaban ka, warna English, warna khali.
export function pickGroup(i18n: unknown, locale: Locale): string {
  const map = readI18n(i18n);
  return map[locale]?.group || map.en?.group || "";
}

// ── Diploma ka shoba: technical (default) ya medical ────────────────────────
// Schema badle baghair `i18n` JSON ke andar `field` key mein rakha jata hai:
//   AiTestDiplomaType.i18n  = { ur: { name }, en: { name }, ar: { name }, field: "medical" }
//   AiTestCertificate.i18n  = { ur: {...}, en: {...}, ar: {...}, field: "medical" }   (jari karte waqt ka snapshot)
// Medical diploma ke certificate / verify page par "ye license nahi" wali line aati hai;
// technical par nahi (owner ka faisla, docs/ai-test-module/03_SEO_DESIGN.md §6).
export const PROGRAM_FIELDS = ["technical", "medical"] as const;
export type ProgramField = (typeof PROGRAM_FIELDS)[number];

export function isProgramField(value: unknown): value is ProgramField {
  return typeof value === "string" && (PROGRAM_FIELDS as readonly string[]).includes(value);
}

export function readProgramField(i18n: unknown): ProgramField {
  if (!i18n || typeof i18n !== "object" || Array.isArray(i18n)) return "technical";
  return (i18n as Record<string, unknown>).field === "medical" ? "medical" : "technical";
}

// Tarjumon ke saath shoba (technical = key hi nahi — purana data waise ka waisa).
export function withProgramField<T extends object>(i18n: T, field: ProgramField): T & { field?: "medical" } {
  const rest = { ...(i18n as Record<string, unknown>) };
  delete rest.field;
  return (field === "medical" ? { ...rest, field: "medical" } : rest) as T & { field?: "medical" };
}

// Text mein Urdu / Arabic huroof hain? (dir / font chunne ke liye)
export function hasArabicScript(text: string) {
  return /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/.test(text);
}

// Level ka naam: "لیول 3 — درمیانہ" → { tag: "لیول 3", label: "درمیانہ" } (cards par sirf lafz).
// Admin ne naam mein " — " na rakha ho to poora naam hi label. (Client components bhi ye file
// import kar sakte hain — yahan database nahi.)
export function splitLevelName(name: string): { tag: string; label: string } {
  const match = /^(.{1,40}?)\s+[—–-]\s+(.{1,60})$/.exec((name || "").trim());
  return match ? { tag: match[1].trim(), label: match[2].trim() } : { tag: "", label: (name || "").trim() };
}
