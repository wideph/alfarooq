"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_LOCALE, getDict, type Locale } from "@/lib/ai-test/i18n";
import { localePrefix } from "@/lib/ai-test/locale-path";

// rawBase: "" (test domain) ya "/kabiliq" (main domain) — zaban ke baghair.
type PortalContext = { rawBase: string; locale: Locale };

const PortalBaseContext = createContext<PortalContext>({ rawBase: "/kabiliq", locale: DEFAULT_LOCALE });

export function PortalProvider({ rawBase, locale, children }: { rawBase: string; locale: Locale; children: ReactNode }) {
  return <PortalBaseContext.Provider value={{ rawBase, locale }}>{children}</PortalBaseContext.Provider>;
}

// "/register" → "/ur/register" (test domain, Urdu), "/en/register" (English),
// "/kabiliq/ar/register" (main domain, Arabic).
export function usePortalHref() {
  const { rawBase, locale } = useContext(PortalBaseContext);
  const base = `${rawBase}${localePrefix(locale)}`;
  return (path: string) => (!path || path === "/" ? base || "/" : `${base}${path}`);
}

export function usePortalRawBase(): string {
  return useContext(PortalBaseContext).rawBase;
}

export function useLocale(): Locale {
  return useContext(PortalBaseContext).locale;
}

// Student ki zaban ki dictionary (src/lib/ai-test/i18n).
export function useT() {
  return getDict(useContext(PortalBaseContext).locale);
}
