import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import NoTranslate from "@/components/NoTranslate";
import { CERT_FONT_VARIABLES } from "@/components/ai-test/certificate/fonts";
import { PORTAL_FONT_VARIABLES } from "@/components/ai-test/portal/fonts";
import LanguageSwitcher, { LanguageLinks } from "@/components/ai-test/portal/LanguageSwitcher";
import { Wordmark } from "@/components/ai-test/portal/Logo";
import { PortalProvider } from "@/components/ai-test/portal/PortalProvider";
import PortalLogoutButton from "@/components/ai-test/portal/PortalLogoutButton";
import { LOCALE_INFO, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { AI_TEST_PORTAL_ID } from "@/lib/ai-test/portal-client";
import { getPortalBase, getPortalRawBase, portalPath } from "@/lib/ai-test/portal-server";
import { getSeoContext } from "@/lib/ai-test/seo";
import { getCurrentStudent } from "@/lib/ai-test/session";

// Kabiliq Test portal (docs/ai-test-module/02_KABILIQ_UPGRADE.md, 03_SEO_DESIGN.md).
// Zaban URL se (Urdu "/", English "/en", Arabic "/ar"); alag domain par bhi yahi
// (middleware rewrite). Har page apna canonical / hreflang deta hai (lib/ai-test/seo.ts).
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
    icons: {
      icon: [
        { url: "/kabiliq-icon.svg", type: "image/svg+xml" },
        { url: `${rawBase}/icon/96`, sizes: "96x96", type: "image/png" },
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

// Pas-manzar ka halka naqsh: lehron ki guth (certificate ke kinare jaisi) — do satrein, aadhi lehr ke farq se.
const PATTERN = encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='200' height='96' viewBox='0 0 200 96'><g fill='none' stroke='#fff' stroke-width='1'><path d='M0 24C33 0 67 0 100 24S167 48 200 24'/><path d='M0 24C33 48 67 48 100 24S167 0 200 24' opacity='.6'/><path d='M-100 72C-67 48-33 48 0 72S67 96 100 72S167 48 200 72'/><path d='M-100 72C-67 96-33 96 0 72S67 48 100 72S167 96 200 72' opacity='.6'/></g></svg>"
);

// Website ke widgets (bot chat, home button) portal par nahi. Ye styles Tailwind
// ki layers se bahar hain — is liye utilities par ghalib (kq-display ke sath
// text-* / leading-* na lagayein).
const PORTAL_CSS = `[data-site-chrome]{display:none!important}
.kq-root{font-family:var(--font-inter),system-ui,sans-serif;line-height:1.65;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
.kq-root:is([data-locale=ur],[data-locale=ar]){font-family:var(--font-urdu-sans),var(--font-inter),system-ui,sans-serif;line-height:1.9;letter-spacing:0}
.kq-root ::selection{background:#99f6e4;color:#0B1F3A}
.kq-root :focus-visible{outline:2px solid #14b8a6;outline-offset:2px;border-radius:.5rem}
.kq-root [id]{scroll-margin-top:5.5rem}
.kq-display{font-weight:700;letter-spacing:-.028em;line-height:1.12;text-wrap:balance}
.kq-root[data-locale=ar] .kq-display{font-family:var(--font-kq-kufi),var(--font-urdu-sans),sans-serif;letter-spacing:0;line-height:1.5}
.kq-root[data-locale=ur] .kq-display{font-family:var(--font-kq-nastaliq),var(--font-urdu-nastaliq),serif;font-weight:700;letter-spacing:0;line-height:2}
.kq-h1{font-size:clamp(2.2rem,3.4vw + 1.2rem,4rem)}
.kq-h2{font-size:clamp(1.7rem,1.8vw + 1.1rem,2.7rem)}
.kq-h3{font-size:clamp(1.25rem,.7vw + 1.05rem,1.6rem)}
.kq-root[data-locale=ur] .kq-h1{font-size:clamp(2rem,3vw + 1.15rem,3.6rem)}
.kq-root[data-locale=ur] .kq-h2{font-size:clamp(1.6rem,1.6vw + 1.05rem,2.45rem)}
.kq-root[data-locale=ur] .kq-h3{font-size:clamp(1.2rem,.45vw + 1.05rem,1.42rem);font-weight:600}
.kq-root[data-locale=ar] .kq-h1{font-size:clamp(2rem,3vw + 1.15rem,3.5rem)}
.kq-lead{font-size:clamp(1.05rem,.45vw + .95rem,1.22rem);line-height:1.75;text-wrap:pretty}
.kq-prose{text-wrap:pretty}
.kq-root[data-locale=ur] :is(.kq-prose,.kq-lead){font-family:var(--font-kq-nastaliq),var(--font-urdu-nastaliq),serif;line-height:2.3;word-spacing:.06em}
.kq-root[data-locale=ur] .kq-prose{font-size:1.05em}
.kq-root[data-locale=ar] :is(.kq-prose,.kq-lead){line-height:2.05}
.kq-pattern{background-image:url("data:image/svg+xml,${PATTERN}");background-size:200px 96px}
.kq-eyebrow{display:inline-flex;align-items:center;gap:.6rem;font-size:.8rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase}
.kq-root:is([data-locale=ur],[data-locale=ar]) .kq-eyebrow{font-size:.95rem;letter-spacing:0;text-transform:none}
.kq-eyebrow::before{content:"";width:1.75rem;height:2px;border-radius:2px;background:currentColor;opacity:.7}
@keyframes kq-rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes kq-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
.kq-rise{animation:kq-rise .8s cubic-bezier(.2,.7,.2,1) both}
.kq-delay-1{animation-delay:.08s}.kq-delay-2{animation-delay:.16s}.kq-delay-3{animation-delay:.24s}.kq-delay-4{animation-delay:.34s}
.kq-float{animation:kq-float 7s ease-in-out infinite}
.kq-float-slow{animation:kq-float 9s ease-in-out -3s infinite}
@supports (animation-timeline:view()){.kq-reveal{animation:kq-rise linear both;animation-timeline:view();animation-range:entry 0% entry 32%}}
@media (prefers-reduced-motion:reduce){.kq-rise,.kq-reveal,.kq-float,.kq-float-slow{animation:none!important}}
.kq-faq summary{list-style:none;cursor:pointer}
.kq-faq summary::-webkit-details-marker{display:none}`;

export default async function KabiliqLayout({ children }: { children: React.ReactNode }) {
  const [base, rawBase, locale] = await Promise.all([getPortalBase(), getPortalRawBase(), getLocale()]);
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
  const anchor = (id: string) => `${home}#${id}`;
  const navLink = "rounded-full px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-[#0B1F3A]";
  const footLink = "text-slate-300 transition hover:text-white";

  return (
    <NoTranslate>
      <style dangerouslySetInnerHTML={{ __html: PORTAL_CSS }} />
      {/* <html lang> main website ka hai — portal ki zaban yahan se (screen reader / search engine). */}
      <script dangerouslySetInnerHTML={{ __html: `document.documentElement.lang=${JSON.stringify(info.htmlLang)}` }} />
      <div
        id={AI_TEST_PORTAL_ID}
        dir={info.dir}
        lang={info.htmlLang}
        data-locale={locale}
        className={`kq-root ${CERT_FONT_VARIABLES} ${PORTAL_FONT_VARIABLES} flex min-h-screen flex-col bg-[#F5F7FA] text-slate-900`}
      >
        <PortalProvider rawBase={rawBase} locale={locale}>
          <a
            href="#kq-main"
            className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-lg"
          >
            {SKIP_LABEL[locale]}
          </a>
          <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
            <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center gap-3 px-4 sm:px-6">
              <Link href={home} aria-label={t.nav.home} className="shrink-0">
                <Wordmark tagline={t.common.tagline} />
              </Link>
              <nav className="ms-5 hidden items-center lg:flex" aria-label={t.nav.home}>
                <Link href={anchor("how")} className={navLink}>
                  {t.nav.how}
                </Link>
                <Link href={anchor("levels")} className={navLink}>
                  {t.nav.levels}
                </Link>
                <Link href={anchor("certificate")} className={navLink}>
                  {t.nav.certificate}
                </Link>
                <Link href={anchor("faq")} className={navLink}>
                  {t.nav.faq}
                </Link>
              </nav>
              <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
                <Link
                  href={portalPath(base, "/verify")}
                  className="hidden h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 md:inline-flex"
                >
                  <ShieldCheck className="h-4 w-4 text-teal-700" />
                  {t.nav.verify}
                </Link>
                <LanguageSwitcher />
                {loggedIn ? (
                  <>
                    <Link
                      href={portalPath(base, "/dashboard")}
                      className="inline-flex h-10 items-center rounded-full bg-[#0B1F3A] px-4 text-sm font-semibold text-white transition hover:bg-[#12305a]"
                    >
                      {t.nav.account}
                    </Link>
                    <PortalLogoutButton />
                  </>
                ) : (
                  <>
                    <Link
                      href={portalPath(base, "/login")}
                      className="inline-flex h-10 items-center rounded-full px-3.5 text-sm font-semibold text-[#0B1F3A] transition hover:bg-slate-100"
                    >
                      {t.nav.login}
                    </Link>
                    <Link
                      href={portalPath(base, "/register")}
                      className="hidden h-10 items-center rounded-full bg-[#0B1F3A] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#12305a] sm:inline-flex"
                    >
                      {t.nav.register}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </header>

          <main id="kq-main" className="flex-1">
            {children}
          </main>

          <footer className="relative overflow-hidden bg-[#081729] text-slate-300">
            <div className="kq-pattern absolute inset-0 opacity-[0.04]" aria-hidden />
            <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1fr]">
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
                    <Link href={portalPath(base, loggedIn ? "/dashboard" : "/register")} className={footLink}>
                      {loggedIn ? t.nav.account : t.nav.register}
                    </Link>
                  </li>
                  {!loggedIn && (
                    <li>
                      <Link href={portalPath(base, "/login")} className={footLink}>
                        {t.nav.login}
                      </Link>
                    </li>
                  )}
                  <li>
                    <Link href={anchor("guidelines")} className={footLink}>
                      {t.footer.guidelines}
                    </Link>
                  </li>
                  <li>
                    <Link href={anchor("levels")} className={footLink}>
                      {t.nav.levels}
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <p className="mb-4 text-sm font-bold text-white">{t.footer.employers}</p>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <Link href={portalPath(base, "/verify")} className={footLink}>
                      {t.nav.verify}
                    </Link>
                  </li>
                  <li>
                    <Link href={anchor("certificate")} className={footLink}>
                      {t.nav.certificate}
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <p className="mb-4 text-sm font-bold text-white">{t.footer.information}</p>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <Link href={anchor("how")} className={footLink}>
                      {t.nav.how}
                    </Link>
                  </li>
                  <li>
                    <Link href={anchor("faq")} className={footLink}>
                      {t.nav.faq}
                    </Link>
                  </li>
                  <li>
                    <Link href={portalPath(base, "/privacy")} className={footLink}>
                      {t.footer.privacy}
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
            <div className="relative border-t border-white/10">
              <p className="mx-auto max-w-6xl px-4 py-4 text-xs leading-6 text-slate-400 sm:px-6">{t.footer.disclaimer}</p>
            </div>
            <div className="relative border-t border-white/10">
              <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-5 sm:flex-row sm:px-6">
                <p className="text-xs text-slate-400">{t.footer.rights(year)}</p>
                <LanguageLinks dark />
              </div>
            </div>
          </footer>
        </PortalProvider>
      </div>
    </NoTranslate>
  );
}
