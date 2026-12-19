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

// Text mein Urdu / Arabic huroof hain? (dir / font chunne ke liye)
export function hasArabicScript(text: string) {
  return /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/.test(text);
}
