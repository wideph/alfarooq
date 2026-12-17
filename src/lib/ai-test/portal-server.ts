import { headers } from "next/headers";

// Alag test domain par middleware "x-ai-test-base: root" bhejta hai → links
// prefix ke baghair ("/register"); main domain par "/ai-test/register".
export async function getPortalBase(): Promise<string> {
  const value = (await headers()).get("x-ai-test-base");
  return value === "root" ? "" : "/ai-test";
}

export function portalPath(base: string, path: string) {
  if (!path || path === "/") return base || "/";
  return `${base}${path}`;
}
