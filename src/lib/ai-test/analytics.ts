// Google Analytics ko bheja jane wala raasta: sawal (query) ke baghair, aur certificate ke number ke baghair
// ("/en/verify/KQ-7F3K-9M2P-4XQA" → "/en/verify/result") — kisi ka number Google ko nahi jata.
export function analyticsPagePath(pathname: string): string {
  const clean = (pathname || "/").split(/[?#]/)[0] || "/";
  return clean.replace(/(\/verify)\/[^/]+/i, "$1/result");
}
