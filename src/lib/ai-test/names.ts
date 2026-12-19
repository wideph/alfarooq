// Certificate ke naam: English huroof (CNIC / passport jaisa) zaroori; Urdu / Arabic
// rasm-ul-khat ikhtiyari. Client (register form) aur server (API) dono yahi chalate hain.

export const NAME_MAX = 80;

export function cleanName(value: unknown): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NAME_MAX);
}

// "Muhammad Ali", "M. Ali Khan", "O'Neil", "Abdul-Rehman".
export function isLatinName(value: string): boolean {
  return /^[A-Za-z][A-Za-z .'-]*$/.test(value) && (value.match(/[A-Za-z]/g) || []).length >= 2;
}

// "محمد علی" (Urdu / Arabic letters, ZWNJ, spaces, dots, dash). Khali bhi theek.
export function isNativeName(value: string): boolean {
  if (!value) return true;
  return (
    /^[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿‌‍ .'-]+$/.test(value) &&
    /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/.test(value)
  );
}
