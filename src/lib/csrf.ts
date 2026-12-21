// CSRF se bachao: data badalne wali API request (POST / PUT / PATCH / DELETE) kisi doosri website ke page se aaye
// (browser "Origin" header mein us ka address bhejta hai) to rad. Cookie "SameSite=Lax" ke upar doosri deewar.
// Origin na ho (server se server, cron) to yeh jaanch lagu nahi — browser cross-site POST par hamesha Origin bhejta hai.
const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function isCrossSiteWrite(method: string, path: string, origin: string | null, hosts: Array<string | null | undefined>): boolean {
  if (!path.startsWith("/api/") || !UNSAFE_METHODS.has(method.toUpperCase()) || !origin) return false;
  let originHost = "";
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return true; // "null" ya bigra hua Origin
  }
  return !hosts.some((item) => item && item.split(",")[0].trim().toLowerCase() === originHost);
}
