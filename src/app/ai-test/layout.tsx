import type { Metadata } from "next";
import Link from "next/link";
import NoTranslate from "@/components/NoTranslate";
import { PortalProvider } from "@/components/ai-test/portal/PortalProvider";
import PortalLogoutButton from "@/components/ai-test/portal/PortalLogoutButton";
import { AI_TEST_PORTAL_ID } from "@/lib/ai-test/portal-client";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { getCurrentStudent } from "@/lib/ai-test/session";
import { getAiTestSettings } from "@/lib/ai-test/settings";
import { DEFAULT_PORTAL_TITLE } from "@/lib/ai-test/texts";

// Student portal (Urdu, RTL). Alag domain par bhi yahi chalta hai (middleware rewrite).
export const metadata: Metadata = {
  title: "AI Test",
  robots: { index: false, follow: false },
  other: { google: "notranslate" },
};

export const dynamic = "force-dynamic";

// Website ke widgets (bot chat, home button) portal par nahi.
const PORTAL_CSS = `[data-site-chrome]{display:none!important}
.ait-root{font-family:var(--font-urdu-sans),var(--font-inter),system-ui,sans-serif;line-height:1.9}
.ait-nastaliq{font-family:var(--font-urdu-nastaliq),var(--font-urdu-sans),serif;line-height:2.3;word-spacing:.06em}`;

export default async function AiTestLayout({ children }: { children: React.ReactNode }) {
  const base = await getPortalBase();
  let title = DEFAULT_PORTAL_TITLE;
  let loggedIn = false;
  try {
    const [settings, student] = await Promise.all([getAiTestSettings(), getCurrentStudent()]);
    title = settings.portalTitle.trim() || DEFAULT_PORTAL_TITLE;
    loggedIn = Boolean(student);
  } catch {
    // Migration baqi ho to bhi layout chale (page khud paigham dikhata hai).
  }

  return (
    <NoTranslate>
      <style dangerouslySetInnerHTML={{ __html: PORTAL_CSS }} />
      <div id={AI_TEST_PORTAL_ID} dir="rtl" lang="ur" className="ait-root min-h-screen bg-gradient-to-b from-slate-50 to-sky-50">
        <PortalProvider base={base}>
          <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4">
              <Link href={portalPath(base, "/")} className="ait-nastaliq text-xl text-slate-900">
                {title}
              </Link>
              <nav className="flex items-center gap-2 text-sm">
                {loggedIn ? (
                  <>
                    <Link
                      href={portalPath(base, "/dashboard")}
                      className="rounded-xl bg-slate-100 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-200"
                    >
                      میرا اکاؤنٹ
                    </Link>
                    <PortalLogoutButton />
                  </>
                ) : (
                  <Link
                    href={portalPath(base, "/login")}
                    className="rounded-xl bg-slate-100 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    لاگ اِن
                  </Link>
                )}
              </nav>
            </div>
          </header>
          <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10">{children}</main>
        </PortalProvider>
      </div>
    </NoTranslate>
  );
}
