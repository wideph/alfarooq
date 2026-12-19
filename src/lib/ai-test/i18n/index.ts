import { ar } from "@/lib/ai-test/i18n/ar";
import { en, type Dict } from "@/lib/ai-test/i18n/en";
import { ur } from "@/lib/ai-test/i18n/ur";

// Kabiliq portal ki zabanen (docs/ai-test-module/02_KABILIQ_UPGRADE.md §1.3).
// Portal pehle Urdu mein khulta hai; cookie "kq_lang" mein student ki pasand.

export type { Dict };

export const LOCALES = ["ur", "en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ur";
export const LOCALE_COOKIE = "kq_lang";

export const LOCALE_INFO: Record<
  Locale,
  { label: string; english: string; dir: "rtl" | "ltr"; htmlLang: string; dateLocale: string }
> = {
  ur: { label: "اردو", english: "Urdu", dir: "rtl", htmlLang: "ur", dateLocale: "ur-PK-u-nu-latn" },
  en: { label: "English", english: "English", dir: "ltr", htmlLang: "en", dateLocale: "en-GB" },
  ar: { label: "العربية", english: "Arabic", dir: "rtl", htmlLang: "ar", dateLocale: "ar-u-ca-gregory-nu-latn" },
};

export const DICTS: Record<Locale, Dict> = { ur, en, ar };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function parseLocale(value: unknown, fallback: Locale = DEFAULT_LOCALE): Locale {
  return isLocale(value) ? value : fallback;
}

export function getDict(locale: Locale): Dict {
  return DICTS[locale];
}

// "20 December 2026" / "20 دسمبر 2026" / "20 ديسمبر 2026" (Pakistan ka waqt).
export function formatDate(value: Date | string | null | undefined, locale: Locale) {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(LOCALE_INFO[locale].dateLocale, {
      timeZone: "Asia/Karachi",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatAmount(value: number) {
  return Math.max(0, Math.round(value)).toLocaleString("en-US");
}

// Cookie likhna (client) — 1 saal, poore domain par.
export function localeCookie(locale: Locale) {
  return `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}
