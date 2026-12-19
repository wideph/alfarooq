// Kabiliq Test portal ki pehchan (client). Main domain par path "/kabiliq/..."
// (purana "/ai-test/..."); alag test domain par path "/" hota hai (middleware
// rewrite) — tab portal layout ka marker element DOM mein hota hai.
export const AI_TEST_PORTAL_ID = "ai-test-portal";

export function isAiTestPath(pathname: string | null | undefined) {
  return Boolean(
    pathname &&
      (pathname === "/ai-test" ||
        pathname.startsWith("/ai-test/") ||
        pathname === "/kabiliq" ||
        pathname.startsWith("/kabiliq/"))
  );
}

export function isAiTestPortalDom() {
  return typeof document !== "undefined" && Boolean(document.getElementById(AI_TEST_PORTAL_ID));
}
