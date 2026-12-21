import type { CSSProperties } from "react";
import { SEAL_EDGE_PATH } from "@/components/ai-test/portal/guilloche-paths";
import { GUILLOCHE_URL } from "@/components/ai-test/portal/guilloche-url";

// Kabiliq ki pehchan: "security document" wali bareek lakeerein (guilloche) — jaisi currency note,
// passport ya sanad par hoti hain. Sab kuch hisaab se banta hai (portal/guilloche-paths.ts):
//   • bare phool (rosette) ek alag file mein — public/kabiliq-guilloche.svg — jo browser ek dafa la kar yaad
//     rakhta hai; yahan sirf <use href="…#kq-rosette"> (har page ka HTML halka rehta hai);
//   • mohr ke chhote hisse (kinara, sunehri rang, gird ki tehreer ka raasta) layout mein ek dafa (GuillocheDefs).
// Tafseel: docs/ai-test-module/03_SEO_DESIGN.md §7.

// Layout mein ek dafa: chhupa hua <svg> jis mein mohr ke mushtarka hisse hain.
export function GuillocheDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
      <defs>
        {/* Mohr: lehrdar kinara, sunehri rang, gird ki tehreer ka raasta */}
        <symbol id="kq-seal-edge" viewBox="-100 -100 200 200">
          <path d={SEAL_EDGE_PATH} />
        </symbol>
        <linearGradient id="kq-seal-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FBEFC4" />
          <stop offset="0.3" stopColor="#E5BC55" />
          <stop offset="0.55" stopColor="#B98A2C" />
          <stop offset="0.8" stopColor="#EBCB73" />
          <stop offset="1" stopColor="#A9791F" />
        </linearGradient>
        <radialGradient id="kq-seal-core" cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#12365B" />
          <stop offset="1" stopColor="#081A31" />
        </radialGradient>
        <path id="kq-seal-ring" d="M0 -62a62 62 0 1 1 0 124a62 62 0 1 1 0 -124" fill="none" />
      </defs>
    </svg>
  );
}

// Bara phool (pas-manzar). Rang `className` ke text-* se (currentColor). Sirf sajawat: file na aaye to
// bas naqsh nahi dikhta.
export function Rosette({ className = "", small = false, style }: { className?: string; small?: boolean; style?: CSSProperties }) {
  return (
    <svg viewBox="-100 -100 200 200" className={className} style={style} aria-hidden focusable="false">
      <use href={`${GUILLOCHE_URL}#${small ? "kq-rosette-sm" : "kq-rosette"}`} x="-100" y="-100" width="200" height="200" />
    </svg>
  );
}

// Bareek tehreer ki lakeer (microtext) — sanad ke kinare jaisi. Sirf sajawat.
export function Microtext({ className = "", text = "KABILIQ · VERIFIED SKILL · CERTIFICATE OF COMPETENCY · " }: { className?: string; text?: string }) {
  return (
    <p className={`kq-microtext ${className}`} aria-hidden dir="ltr">
      {text.repeat(14)}
    </p>
  );
}

// Sunehri mohr: lehrdar kinara, gird ghoomti tehreer, beech mein ✓.
export function Seal({ className = "", spin = true, label = "KABILIQ • VERIFIED SKILL • KABILIQ • VERIFIED SKILL • " }: { className?: string; spin?: boolean; label?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" className={className} style={{ direction: "ltr" }} aria-hidden focusable="false">
      <use href="#kq-seal-edge" x="-100" y="-100" width="200" height="200" fill="url(#kq-seal-gold)" />
      <circle r="78" fill="url(#kq-seal-core)" />
      <circle r="78" fill="none" stroke="#F3DC96" strokeWidth="1.2" />
      <g className={spin ? "kq-spin-slow" : undefined} style={{ transformOrigin: "0 0", transformBox: "view-box" }}>
        <text fill="#F3DC96" fontSize="10.8" fontWeight="700" style={{ fontFamily: "var(--font-cert-display), Georgia, serif" }}>
          <textPath href="#kq-seal-ring" startOffset="0" textLength="386" lengthAdjust="spacing">
            {label}
          </textPath>
        </text>
      </g>
      <circle r="47" fill="none" stroke="#F3DC96" strokeWidth="0.8" opacity="0.7" />
      <circle r="41" fill="url(#kq-seal-gold)" />
      <path d="M-17 1 L-5 13 L18 -12" fill="none" stroke="#0B1F3A" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
