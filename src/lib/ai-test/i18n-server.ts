import { cookies, headers } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, getDict, isLocale, parseLocale, type Locale } from "@/lib/ai-test/i18n";
import { PORTAL_GEO_LOCALE_HEADER, PORTAL_LOCALE_HEADER, localeFromReferer } from "@/lib/ai-test/locale-path";

// Server components / route handlers: student ki zaban.
//   Pages: URL se ("/ur/...", "/en/...", "/ar/...") — middleware header "x-kq-lang" bhejta hai.
//   API (/api/ai-test/...): jis page se request aayi us ki zaban (Referer), warna visitor ki
//   khud chuni hui zaban (cookie "kq_lang"), warna Urdu.
export async function getLocale(): Promise<Locale> {
  try {
    const list = await headers();
    const fromUrl = list.get(PORTAL_LOCALE_HEADER);
    if (isLocale(fromUrl)) return fromUrl;
    const fromPage = localeFromReferer(list.get("referer"));
    if (fromPage) return fromPage;
    return parseLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  } catch {
    return DEFAULT_LOCALE;
  }
}

// Visitor ke mulk ki zaban (Pakistan → ur, Arab mumalik → ar, baqi → en); mulk maloom na ho to null.
export async function getGeoLocale(): Promise<Locale | null> {
  try {
    const value = (await headers()).get(PORTAL_GEO_LOCALE_HEADER);
    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
}

export async function getServerDict() {
  const locale = await getLocale();
  return { locale, t: getDict(locale) };
}
