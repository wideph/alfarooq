// Certificate number: "KQ-7F3K-9M2P-4XQA" — 12 Crockford base32 huroof (60 bit
// random; I, L, O, U nahi taa ke parhne / likhne mein ghalti na ho). Client (verify
// form) aur server dono yahi chalate hain.

export const CERT_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const CERT_PREFIX = "KQ";
const BODY_LENGTH = 12;

export function formatCertificateCode(body: string) {
  return `${CERT_PREFIX}-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;
}

export function generateCertificateCode(): string {
  const bytes = new Uint8Array(BODY_LENGTH);
  globalThis.crypto.getRandomValues(bytes);
  let body = "";
  for (const byte of bytes) body += CERT_ALPHABET[byte & 31];
  return formatCertificateCode(body);
}

// Likha hua number → asal shakl (ya null). Chhote huroof, spaces, dash, "KQ" ho
// ya na ho; O → 0, I / L → 1 (Crockford).
export function normalizeCertificateCode(input: unknown): string | null {
  let text = String(input ?? "")
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "");
  if (text.length === BODY_LENGTH + CERT_PREFIX.length && text.startsWith(CERT_PREFIX)) {
    text = text.slice(CERT_PREFIX.length);
  }
  if (text.length !== BODY_LENGTH) return null;
  text = text.replace(/O/g, "0").replace(/[IL]/g, "1");
  for (const char of text) if (!CERT_ALPHABET.includes(char)) return null;
  return formatCertificateCode(text);
}
