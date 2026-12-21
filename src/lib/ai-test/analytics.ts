// Google Analytics ko bheja jane wala raasta: sawal (query) ke baghair, aur certificate ke number ke baghair
// ("/en/verify/KQ-7F3K-9M2P-4XQA" → "/en/verify/result") — kisi ka number Google ko nahi jata.
export function analyticsPagePath(pathname: string): string {
  const clean = (pathname || "/").split(/[?#]/)[0] || "/";
  return clean.replace(/(\/verify)\/[^/]+/i, "$1/result");
}

// Pichla page (referrer): apni site ka ho to upar wala saaf raasta; bahar ka ho to sirf us ka domain + raasta
// (query ke baghair). Ghalat / khali → "".
export function analyticsReferrer(referrer: string, origin: string): string {
  if (!referrer) return "";
  try {
    const url = new URL(referrer);
    if (url.origin === origin) return `${url.origin}${analyticsPagePath(url.pathname)}`;
    return `${url.origin}${url.pathname}`;
  } catch {
    return "";
  }
}

// GA ke har hit (page_view, scroll, clicks …) par jane wale page ke khane — browser ke asal address ki jagah.
export function analyticsPageFields(location: { origin: string; pathname: string }, referrer: string) {
  const path = analyticsPagePath(location.pathname);
  return {
    page_path: path,
    page_location: `${location.origin}${path}`,
    page_referrer: analyticsReferrer(referrer, location.origin),
  };
}
