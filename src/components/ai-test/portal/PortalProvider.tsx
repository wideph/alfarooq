"use client";

import { createContext, useContext, type ReactNode } from "react";

const PortalBaseContext = createContext("/ai-test");

export function PortalProvider({ base, children }: { base: string; children: ReactNode }) {
  return <PortalBaseContext.Provider value={base}>{children}</PortalBaseContext.Provider>;
}

// "/register" → "/ai-test/register" (main domain) ya "/register" (test domain).
export function usePortalHref() {
  const base = useContext(PortalBaseContext);
  return (path: string) => (!path || path === "/" ? base || "/" : `${base}${path}`);
}
