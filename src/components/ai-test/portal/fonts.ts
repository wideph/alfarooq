import { Fraunces, Noto_Kufi_Arabic, Noto_Nastaliq_Urdu } from "next/font/google";

// Portal ke display fonts (sirf zaroorat par load — preload nahi):
//   Urdu    → Noto Nastaliq Urdu, variable (400–700): surkhiyan gehri, matn halka.
//   Arabic  → Noto Kufi Arabic: surkhiyon ke liye jadeed, idaron jaisa khat.
//   English → Fraunces (serif, optical size): certificate jaisa bawaqar, magar jadeed.
// Matn / interface: root layout ke Inter + Noto Sans Arabic.
const nastaliq = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  variable: "--font-kq-nastaliq",
  display: "swap",
  preload: false,
});

const kufi = Noto_Kufi_Arabic({
  subsets: ["arabic"],
  weight: ["500", "600", "700"],
  variable: "--font-kq-kufi",
  display: "swap",
  preload: false,
});

const serif = Fraunces({
  subsets: ["latin"],
  variable: "--font-kq-serif",
  display: "swap",
  preload: false,
  axes: ["opsz"],
});

export const PORTAL_FONT_VARIABLES = `${nastaliq.variable} ${kufi.variable} ${serif.variable}`;
