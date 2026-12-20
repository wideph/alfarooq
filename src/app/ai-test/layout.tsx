import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Script from "next/script";
import { ShieldCheck } from "lucide-react";
import NoTranslate from "@/components/NoTranslate";
import { CERT_FONT_VARIABLES } from "@/components/ai-test/certificate/fonts";
import { PORTAL_CSS } from "@/components/ai-test/portal/css";
import { PORTAL_FONT_VARIABLES } from "@/components/ai-test/portal/fonts";
import LanguageSwitcher, { LanguageLinks } from "@/components/ai-test/portal/LanguageSwitcher";
import { Wordmark } from "@/components/ai-test/portal/Logo";
import { PortalProvider } from "@/components/ai-test/portal/PortalProvider";
import PortalLogoutButton from "@/components/ai-test/portal/PortalLogoutButton";
import { DesktopNav, HideDuringTest, LanguageSuggestion, MobileMenu, type NavItem } from "@/components/ai-test/portal/SiteNav";
import { LOCALE_INFO, getDict } from "@/lib/ai-test/i18n";
import { getGeoLocale, getLocale } from "@/lib/ai-test/i18n-server";
import { AI_TEST_PORTAL_ID } from "@/lib/ai-test/portal-client";
import { getPortalBase, getPortalRawBase, portalPath } from "@/lib/ai-test/portal-server";
import { analyticsId, getSeoContext } from "@/lib/ai-test/seo";
import { getCurrentStudent } from "@/lib/ai-test/session";

// Kabiliq Test portal (docs/ai-test-module/02_KABILIQ_UPGRADE.md, 03_SEO_DESIGN.md).
// Zaban URL se ("/ur", "/en", "/ar"); alag domain par bhi yahi (middleware rewrite).
// Har page apna canonical / hreflang deta hai (lib/ai-test/seo.ts).
export async function generateMetadata(): Promise<Metadata> {
  const t = getDict(await getLocale());
  const { origin, rawBase } = await getSeoContext();
  const google = process.env.KABILIQ_GOOGLE_SITE_VERIFICATION || "";
  const bing = process.env.KABILIQ_BING_SITE_VERIFICATION || "";
  return {
    ...(origin ? { metadataBase: new URL(origin) } : {}),
    title: { default: t.seo.homeTitle, template: `%s · Kabiliq` },
    description: t.seo.homeDescription,
    applicationName: "Kabiliq",
    // Har page khud batata hai ke index ho ya nahi (default: nahi).
    robots: { index: false, follow: false },
    // Google search mein nishan: pehle PNG (Google ki fehrist mein SVG nahi — pehla link PNG ho),
    // aakhir mein SVG (browser aakhri munasib nishan leta hai). Sab crawl ho sakne wale, "noindex" ke baghair.
    icons: {
      icon: [
        { url: `${rawBase}/icon/48`, sizes: "48x48", type: "image/png" },
        { url: `${rawBase}/icon/96`, sizes: "96x96", type: "image/png" },
        { url: `${rawBase}/icon/192`, sizes: "192x192", type: "image/png" },
        { url: "/kabiliq-icon.svg", type: "image/svg+xml", sizes: "any" },
      ],
      apple: [{ url: `${rawBase}/icon/180`, sizes: "180x180", type: "image/png" }],
    },
    manifest: `${rawBase}/manifest.webmanifest`,
    formatDetection: { telephone: false, email: false, address: false },
    ...(google || bing
      ? { verification: { ...(google ? { google } : {}), ...(bing ? { other: { "msvalidate.01": bing } } : {}) } }
      : {}),
    other: { google: "notranslate" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0B1F3A",
};

export const dynamic = "force-dynamic";

const SKIP_LABEL = { ur: "اصل مواد پر جائیں", en: "Skip to content", ar: "تخطَّ إلى المحتوى" } as const;

export default async function KabiliqLayout({ children }: { children: React.ReactNode }) {
  const [base, rawBase, locale, geoLocale] = await Promise.all([getPortalBase(), getPortalRawBase(), getLocale(), getGeoLocale()]);
  const t = getDict(locale);
  const info = LOCALE_INFO[locale];
  let loggedIn = false;
  try {
    loggedIn = Boolean(await getCurrentStudent());
  } catch {
    // Migration baqi ho to bhi layout chale (page khud paigham dikhata hai).
  }
  const year = new Date().getFullYear();
  const home = portalPath(base, "/");
  const to = (path: string) => portalPath(base, path);
  const navItems: NavItem[] = [
    { href: `${home}#how`, label: t.nav.how },
    { href: to("/programs"), label: t.nav.programs, match: "/programs" },
    { href: to("/certificate"), label: t.nav.certificate, match: "/certificate" },
    { href: to("/faq"), label: t.nav.faq, match: "/faq" },
  ];
  const footLink = "text-slate-300 transition hover:text-white";
  // Google Analytics: sirf asal (test) domain par aur sirf tab jab Vercel mein KABILIQ_GA_ID set ho.
  const gaId = analyticsId(rawBase);

  return (
    <NoTranslate>
      <style dangerouslySetInnerHTML={{ __html: PORTAL_CSS }} />
      {/* <html lang> main website ka hai — portal ki zaban yahan se (screen reader / search engine). */}
      <script dangerouslySetInnerHTML={{ __html: `document.documentElement.lang=${JSON.stringify(info.htmlLang)}` }} />
      {gaId && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
          <Script id="kq-ga" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
          </Script>
        </>
      )}
      <div
        id={AI_TEST_PORTAL_ID}
        dir={info.dir}
        lang={info.htmlLang}
        data-locale={locale}
        className={`kq-root ${CERT_FONT_VARIABLES} ${PORTAL_FONT_VARIABLES} flex min-h-screen flex-col bg-[#F4F7FB] text-slate-900`}
      >
        <PortalProvider rawBase={rawBase} locale={locale}>
          <a
            href="#kq-main"
            className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-lg"
          >
            {SKIP_LABEL[locale]}
          </a>
          <LanguageSuggestion suggested={geoLocale} />
          <header className="kq-header sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-md">
            <div className="mx-auto flex h-[4.25rem] max-w-[76rem] items-center gap-2 px-4 sm:px-8">
              <Link href={home} aria-label={t.nav.home} className="shrink-0">
                <Wordmark tagline={t.common.tagline} />
              </Link>
              <DesktopNav items={navItems} label={t.nav.menu} />
              <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
                <HideDuringTest>
                  <Link
                    href={to("/verify")}
                    aria-label={t.nav.verify}
                    title={t.nav.verify}
                    className="hidden h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 lg:inline-flex"
                  >
                    <ShieldCheck className="h-4 w-4 text-teal-700" />
                    {/* 1024–1279px par sirf nishan (jagah kam), us se bari screen par matn bhi. */}
                    <span className="hidden xl:inline">{t.nav.verify}</span>
                  </Link>
                </HideDuringTest>
                <LanguageSwitcher />
                <HideDuringTest>
                  {loggedIn ? (
                    <>
                      <Link
                        href={to("/dashboard")}
                        className="kq-btn-brand hidden h-10 items-center rounded-full px-4 text-sm font-semibold text-white sm:inline-flex"
                      >
                        {t.nav.account}
                      </Link>
                      <PortalLogoutButton />
                    </>
                  ) : (
                    <>
                      <Link
                        href={to("/login")}
                        className="inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-sm font-semibold text-[#0B1F3A] transition hover:bg-slate-100 max-[399px]:hidden sm:px-3.5"
                      >
                        {t.nav.login}
                      </Link>
                      <Link href={to("/register")} className="kq-btn-brand hidden h-10 items-center rounded-full px-4 text-sm font-semibold text-white sm:inline-flex">
                        {t.nav.register}
                      </Link>
                    </>
                  )}
                </HideDuringTest>
                <MobileMenu
                  items={navItems}
                  verifyHref={to("/verify")}
                  primary={loggedIn ? { href: to("/dashboard"), label: t.nav.account } : { href: to("/register"), label: t.nav.register }}
                  secondary={loggedIn ? undefined : { href: to("/login"), label: t.nav.login }}
                />
              </div>
            </div>
          </header>

          <main id="kq-main" className="flex-1">
            {children}
          </main>

          <HideDuringTest>
            <footer className="kq-footer relative overflow-hidden bg-[#081729] text-slate-300">
              <div className="kq-pattern absolute inset-0 opacity-[0.04]" aria-hidden />
              <div className="relative mx-auto grid max-w-[76rem] gap-10 px-5 py-14 sm:px-8 md:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1fr]">
                <div className="space-y-4">
                  <Wordmark tone="light" />
                  <p className="kq-prose max-w-sm text-sm text-slate-300">{t.footer.about}</p>
                  <p className="flex items-center gap-2 text-xs text-teal-200/90">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    {t.footer.secure}
                  </p>
                </div>
                <div>
                  <p className="mb-4 text-sm font-bold text-white">{t.footer.candidates}</p>
                  <ul className="space-y-2.5 text-sm">
                    <li>
                      <Link href={to(loggedIn ? "/dashboard" : "/register")} className={footLink}>
                        {loggedIn ? t.nav.account : t.nav.register}
                      </Link>
                    </li>
                    {!loggedIn && (
                      <li>
                        <Link href={to("/login")} className={footLink}>
                          {t.nav.login}
                        </Link>
                      </li>
                    )}
                    <li>
                      <Link href={to("/guidelines")} className={footLink}>
                        {t.footer.guidelines}
                      </Link>
                    </li>
                    <li>
                      <Link href={to("/programs")} className={footLink}>
                        {t.pages.programs.eyebrow}
                      </Link>
                    </li>
                  </ul>
                </div>
                <div>
                  <p className="mb-4 text-sm font-bold text-white">{t.footer.employers}</p>
                  <ul className="space-y-2.5 text-sm">
                    <li>
                      <Link href={to("/verify")} className={footLink}>
                        {t.nav.verify}
                      </Link>
                    </li>
                    <li>
                      <Link href={to("/certificate")} className={footLink}>
                        {t.nav.certificate}
                      </Link>
                    </li>
                  </ul>
                </div>
                <div>
                  <p className="mb-4 text-sm font-bold text-white">{t.footer.information}</p>
                  <ul className="space-y-2.5 text-sm">
                    <li>
                      <Link href={`${home}#how`} className={footLink}>
                        {t.nav.how}
                      </Link>
                    </li>
                    <li>
                      <Link href={to("/faq")} className={footLink}>
                        {t.nav.faq}
                      </Link>
                    </li>
                    <li>
                      <Link href={to("/privacy")} className={footLink}>
                        {t.footer.privacy}
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
              <div className="relative border-t border-white/10">
                <p className="mx-auto max-w-[76rem] px-5 py-4 text-xs leading-6 text-slate-400 sm:px-8">{t.footer.disclaimer}</p>
              </div>
              <div className="relative border-t border-white/10">
                <div className="mx-auto flex max-w-[76rem] flex-col items-center justify-between gap-4 px-5 py-5 sm:flex-row sm:px-8">
                  <p className="text-xs text-slate-400">{t.footer.rights(year)}</p>
                  <LanguageLinks dark />
                </div>
              </div>
            </footer>
          </HideDuringTest>
        </PortalProvider>
      </div>
    </NoTranslate>
  );
}
