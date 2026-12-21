"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, Globe, Menu, ShieldCheck, X } from "lucide-react";
import { LanguageLinks, useLocaleLinks } from "@/components/ai-test/portal/LanguageSwitcher";
import { useLocale, usePortalRawBase, useT } from "@/components/ai-test/portal/PortalProvider";
import { primaryLinkClass, secondaryLinkClass } from "@/components/ai-test/portal/styles";
import { LOCALE_COOKIE, LOCALE_INFO, getDict, type Locale } from "@/lib/ai-test/i18n";
import { portalInnerPath } from "@/lib/ai-test/locale-path";

// Header ke links (layout server se zaban wale addresses deta hai).
export type NavItem = { href: string; label: string; match?: string };

function useInnerPath() {
  return portalInnerPath(usePathname() || "/", usePortalRawBase());
}

// Test ke dauran sirf nishan: links / footer / logout nahi (dhyan na bate, ghalti se page na chhoote).
export function HideDuringTest({ children }: { children: ReactNode }) {
  return useInnerPath() === "/test" ? null : <>{children}</>;
}

export function DesktopNav({ items, label }: { items: NavItem[]; label: string }) {
  const inner = useInnerPath();
  if (inner === "/test") return null;
  return (
    <nav className="ms-4 hidden items-center gap-0.5 lg:flex xl:ms-7" aria-label={label}>
      {items.map((item) => {
        const active = Boolean(item.match) && (inner === item.match || inner.startsWith(`${item.match}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`relative rounded-full px-3.5 py-2 text-sm font-semibold transition ${
              active
                ? "text-white after:absolute after:inset-x-3.5 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-[#E3B755]"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

// Mobile / tablet: ek button → saaf, bare links ki patti.
export function MobileMenu({
  items,
  verifyHref,
  primary,
  secondary,
}: {
  items: NavItem[];
  verifyHref: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
}) {
  const t = useT();
  const locale = useLocale();
  const inner = useInnerPath();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const Chevron = LOCALE_INFO[locale].dir === "rtl" ? ChevronLeft : ChevronRight;

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (inner === "/test") return null;
  const close = () => setOpen(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="kq-mobile-menu"
        aria-label={open ? t.nav.close : t.nav.menu}
        className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-white/[0.06] text-white transition hover:bg-white/15"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      {open && (
        <div id="kq-mobile-menu" className="absolute inset-x-0 top-full">
          <button type="button" aria-label={t.nav.close} onClick={close} className="absolute inset-x-0 top-0 h-[100dvh] w-full cursor-default bg-[#06111F]/60 backdrop-blur-[2px]" />
          <div className="kq-sheet relative mx-3 mt-2 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-2xl border border-[#E4DDCC] bg-[#FFFEFA] p-3 text-slate-900 shadow-2xl shadow-black/40">
            <nav aria-label={t.nav.menu}>
              <ul>
                {items.map((item) => {
                  const active = Boolean(item.match) && (inner === item.match || inner.startsWith(`${item.match}/`));
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={close}
                        aria-current={active ? "page" : undefined}
                        className={`flex min-h-12 items-center justify-between gap-3 rounded-2xl px-4 text-base font-semibold ${
                          active ? "bg-teal-50 text-teal-900" : "text-[#0B1F3A] hover:bg-slate-50"
                        }`}
                      >
                        {item.label}
                        <Chevron className="h-4 w-4 text-slate-400" />
                      </Link>
                    </li>
                  );
                })}
                <li>
                  <Link
                    href={verifyHref}
                    onClick={close}
                    className="flex min-h-12 items-center justify-between gap-3 rounded-2xl px-4 text-base font-semibold text-[#0B1F3A] hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2.5">
                      <ShieldCheck className="h-5 w-5 text-teal-700" /> {t.nav.verify}
                    </span>
                    <Chevron className="h-4 w-4 text-slate-400" />
                  </Link>
                </li>
              </ul>
            </nav>
            <div className="mt-2 grid gap-2 border-t border-slate-100 pt-3">
              <Link href={primary.href} onClick={close} className={primaryLinkClass}>
                {primary.label}
              </Link>
              {secondary && (
                <Link href={secondary.href} onClick={close} className={secondaryLinkClass}>
                  {secondary.label}
                </Link>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 px-1 pt-3">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Globe className="h-4 w-4" /> {t.common.language}
              </span>
              <LanguageLinks />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Visitor ke mulk ki zaban page ki zaban se mukhtalif ho (misal: Pakistan mein English page —
// Google ke natije se) aur us ne khud koi zaban na chuni ho → upar ek halki patti:
// "یہ ویب سائٹ اردو میں دیکھیں". Sirf browser mein banti hai (search engine ke matn mein nahi aati).
export function LanguageSuggestion({ suggested }: { suggested: Locale | null }) {
  const locale = useLocale();
  const t = useT();
  const { inner, hrefFor, remember } = useLocaleLinks();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!suggested || suggested === locale) return;
    const chosen = document.cookie.split("; ").some((item) => item.startsWith(`${LOCALE_COOKIE}=`));
    setShow(!chosen);
  }, [suggested, locale]);

  if (!show || !suggested || inner === "/test") return null;
  const info = LOCALE_INFO[suggested];
  return (
    <div data-nosnippet className="relative z-50 border-b border-[#E3B755]/30 bg-[#FBF3D9]">
      <div className="mx-auto flex max-w-[78rem] items-center justify-center gap-2 px-4 py-2 sm:px-8">
        <a
          href={hrefFor(suggested)}
          hrefLang={info.htmlLang}
          lang={info.htmlLang}
          dir={info.dir}
          onClick={() => remember(suggested)}
          className="inline-flex min-h-9 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-teal-900 shadow-sm ring-1 ring-teal-900/10 transition hover:bg-teal-100"
        >
          <Globe className="h-4 w-4 text-teal-700" />
          {getDict(suggested).common.viewInLanguage}
        </a>
        <button
          type="button"
          aria-label={t.nav.close}
          onClick={() => {
            // Maujooda zaban hi us ki pasand — dobara na poochein.
            remember(locale);
            setShow(false);
          }}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-teal-900/70 transition hover:bg-teal-100 hover:text-teal-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
