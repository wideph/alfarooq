import { cookies, headers } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, getDict, isLocale, parseLocale, type Locale } from "@/lib/ai-test/i18n";
import { PORTAL_LOCALE_HEADER } from "@/lib/ai-test/locale-path";

// Server components / route handlers: student ki zaban.
//   Pages: URL se ("/en/...", "/ar/...", Urdu bina prefix) — middleware header "x-kq-lang" bhejta hai.
//   API (/api/ai-test/...): cookie "kq_lang" (middleware URL ki zaban cookie mein bhi rakhta hai).
export async function getLocale(): Promise<Locale> {
  try {
    const fromUrl = (await headers()).get(PORTAL_LOCALE_HEADER);
    if (isLocale(fromUrl)) return fromUrl;
    return parseLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  } catch {
    return DEFAULT_LOCALE;
  }
}

export async function getServerDict() {
  const locale = await getLocale();
  return { locale, t: getDict(locale) };
}
