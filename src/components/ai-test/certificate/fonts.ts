import { Amiri, Cinzel, Cormorant_Garamond } from "next/font/google";

// Certificate (canvas) ke fonts — sirf zaroorat par load (preload nahi). Urdu ke
// liye root layout ka Noto Nastaliq (--font-urdu-nastaliq).
const certSerif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cert-serif",
  display: "swap",
  preload: false,
});

const certDisplay = Cinzel({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-cert-display",
  display: "swap",
  preload: false,
});

const certArabic = Amiri({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-cert-arabic",
  display: "swap",
  preload: false,
});

export const CERT_FONT_VARIABLES = `${certSerif.variable} ${certDisplay.variable} ${certArabic.variable}`;
