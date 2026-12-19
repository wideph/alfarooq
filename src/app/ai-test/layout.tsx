import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import NoTranslate from "@/components/NoTranslate";
import { CERT_FONT_VARIABLES } from "@/components/ai-test/certificate/fonts";
import LanguageSwitcher, { LanguageLinks } from "@/components/ai-test/portal/LanguageSwitcher";
import { Wordmark } from "@/components/ai-test/portal/Logo";
import { PortalProvider } from "@/components/ai-test/portal/PortalProvider";
import PortalLogoutButton from "@/components/ai-test/portal/PortalLogoutButton";
import { LOCALE_INFO, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { AI_TEST_PORTAL_ID } from "@/lib/ai-test/portal-client";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { getCurrentStudent } from "@/lib/ai-test/session";

// Kabiliq Test portal (docs/ai-test-module/02_KABILIQ_UPGRADE.md). Zaban cookie
// se (Urdu default, English, Arabic); alag domain par bhi yahi (middleware rewrite).
export async function generateMetadata(): Promise<Metadata> {
  const t = getDict(await getLocale());
  return {
    title: { default: `${t.common.testName} — ${t.common.tagline}`, template: `%s · Kabiliq` },
    description: t.home.subtitle,
    applicationName: "Kabiliq",
    robots: { index: false, follow: false },
    icons: { icon: "/kabiliq-icon.svg" },
    other: { google: "notranslate" },
  };
}

export const dynamic = "force-dynamic";

// Website ke widgets (bot chat, home button) portal par nahi.
const PORTAL_CSS = `[data-site-chrome]{display:none!important}
.kq-root{font-family:var(--font-inter),system-ui,sans-serif;line-height:1.65;-webkit-font-smoothing:antialiased}
.kq-root[data-locale=ur],.kq-root[data-locale=ar]{font-family:var(--font-urdu-sans),var(--font-inter),system-ui,sans-serif;line-height:1.95}
.kq-display{font-weight:700;letter-spacing:-.02em;line-height:1.2}
.kq-root[data-locale=ar] .kq-display{font-weight:600;letter-spacing:0;line-height:1.5}
.kq-root[data-locale=ur] .kq-display{font-family:var(--font-urdu-nastaliq),var(--font-urdu-sans),serif;font-weight:400;letter-spacing:0;line-height:2.15}
.kq-root[data-locale=ur] .kq-prose{font-family:var(--font-urdu-nastaliq),var(--font-urdu-sans),serif;line-height:2.35;word-spacing:.05em}
.kq-grid{background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:44px 44px}`;

export default async function KabiliqLayout({ children }: { children: React.ReactNode }) {
  const [base, locale] = await Promise.all([getPortalBase(), getLocale()]);
  const t = getDict(locale);
  const info = LOCALE_INFO[locale];
  let loggedIn = false;
  try {
    loggedIn = Boolean(await getCurrentStudent());
  } catch {
    // Migration baqi ho to bhi layout chale (page khud paigham dikhata hai).
  }
  const year = new Date().getFullYear();

  return (
    <NoTranslate>
      <style dangerouslySetInnerHTML={{ __html: PORTAL_CSS }} />
      <div
        id={AI_TEST_PORTAL_ID}
        dir={info.dir}
        lang={info.htmlLang}
        data-locale={locale}
        className={`kq-root ${CERT_FONT_VARIABLES} flex min-h-screen flex-col bg-[#F4F7FA] text-slate-900`}
      >
        <PortalProvider base={base} locale={locale}>
          <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
              <Link href={portalPath(base, "/")} aria-label={t.nav.home}>
                <Wordmark tagline={t.common.tagline} />
              </Link>
              <nav className="ms-auto flex items-center gap-1.5 text-sm">
                <Link
                  href={portalPath(base, "/verify")}
                  className="hidden h-10 items-center gap-1.5 rounded-xl px-3 font-semibold text-slate-700 hover:bg-slate-100 md:inline-flex"
                >
                  <ShieldCheck className="h-4 w-4 text-teal-700" />
                  {t.nav.verify}
                </Link>
                <LanguageSwitcher />
                {loggedIn ? (
                  <>
                    <Link
                      href={portalPath(base, "/dashboard")}
                      className="inline-flex h-10 items-center rounded-xl bg-slate-900 px-3.5 font-semibold text-white hover:bg-slate-800"
                    >
                      {t.nav.account}
                    </Link>
                    <PortalLogoutButton />
                  </>
                ) : (
                  <Link
                    href={portalPath(base, "/login")}
                    className="inline-flex h-10 items-center rounded-xl bg-slate-900 px-3.5 font-semibold text-white hover:bg-slate-800"
                  >
                    {t.nav.login}
                  </Link>
                )}
              </nav>
            </div>
          </header>

          <main className="flex-1">{children}</main>

          <footer className="border-t border-slate-200 bg-white">
            <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[1.6fr_1fr_1fr]">
              <div className="space-y-3">
                <Wordmark />
                <p className="max-w-md text-sm leading-7 text-slate-600">{t.footer.about}</p>
                <p className="text-xs text-slate-500">{t.footer.secure}</p>
              </div>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href={portalPath(base, "/")} className="text-slate-600 hover:text-teal-700">
                    {t.nav.home}
                  </Link>
                </li>
                <li>
                  <Link href={portalPath(base, "/verify")} className="text-slate-600 hover:text-teal-700">
                    {t.nav.verify}
                  </Link>
                </li>
                <li>
                  <Link href={portalPath(base, loggedIn ? "/dashboard" : "/login")} className="text-slate-600 hover:text-teal-700">
                    {loggedIn ? t.nav.account : t.nav.login}
                  </Link>
                </li>
              </ul>
              <div className="space-y-2 text-sm">
                <p className="font-semibold text-slate-800">{t.common.language}</p>
                <LanguageLinks />
              </div>
            </div>
            <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-500">{t.footer.rights(year)}</div>
          </footer>
        </PortalProvider>
      </div>
    </NoTranslate>
  );
}
