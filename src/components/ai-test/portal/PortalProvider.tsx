"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_LOCALE, getDict, type Locale } from "@/lib/ai-test/i18n";

type PortalContext = { base: string; locale: Locale };

const PortalBaseContext = createContext<PortalContext>({ base: "/kabiliq", locale: DEFAULT_LOCALE });

export function PortalProvider({ base, locale, children }: { base: string; locale: Locale; children: ReactNode }) {
  return <PortalBaseContext.Provider value={{ base, locale }}>{children}</PortalBaseContext.Provider>;
}

// "/register" → "/kabiliq/register" (main domain) ya "/register" (test domain).
export function usePortalHref() {
  const { base } = useContext(PortalBaseContext);
  return (path: string) => (!path || path === "/" ? base || "/" : `${base}${path}`);
}

export function useLocale(): Locale {
  return useContext(PortalBaseContext).locale;
}

// Student ki zaban ki dictionary (src/lib/ai-test/i18n).
export function useT() {
  return getDict(useContext(PortalBaseContext).locale);
}
