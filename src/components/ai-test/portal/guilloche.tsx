import type { CSSProperties } from "react";

// Kabiliq ki pehchan: "security document" wali bareek lakeerein (guilloche) — jaisi currency note,
// passport ya sanad par hoti hain. Sab kuch hisaab se banta hai (koi tasveer file nahi), ek dafa
// layout mein <symbol> ki shakl mein, phir har jagah <use> se (docs/ai-test-module/03_SEO_DESIGN.md §7).

const TAU = Math.PI * 2;
const round = (value: number) => Math.round(value * 100) / 100;

// Lehrdar daira: r(θ) = radius + amp·sin(lobes·θ) + amp2·sin(lobes2·θ)
function wavyCircle(radius: number, amp: number, lobes: number, amp2 = 0, lobes2 = 0, samples = 14): string {
  const steps = Math.max(lobes, lobes2, 1) * samples;
  let d = "";
  for (let index = 0; index < steps; index += 1) {
    const theta = (index / steps) * TAU;
    const r = radius + amp * Math.sin(lobes * theta) + amp2 * Math.sin(lobes2 * theta);
    d += `${index === 0 ? "M" : "L"}${round(r * Math.cos(theta))} ${round(r * Math.sin(theta))}`;
  }
  return `${d}Z`;
}

type Ring = { radius: number; amp: number; lobes: number; copies: number; amp2?: number; lobes2?: number; opacity?: number };

// Phool (rosette): har halqa ek lehrdar daira hai jo thora thora ghuma kar kai dafa dohraya jata hai —
// yahi cheez "guth" banati hai. Paimaish: 200 × 200 (markaz 0,0).
const ROSETTE_RINGS: Ring[] = [
  { radius: 86, amp: 9, lobes: 36, copies: 6, opacity: 0.9 },
  { radius: 68, amp: 11, lobes: 24, copies: 8, amp2: 3, lobes2: 72, opacity: 0.85 },
  { radius: 47, amp: 10, lobes: 16, copies: 8, opacity: 0.8 },
  { radius: 27, amp: 8, lobes: 12, copies: 6, amp2: 2, lobes2: 36, opacity: 0.75 },
];

function ringMarkup(ring: Ring, key: string) {
  const id = `kq-g-${key}`;
  const step = 360 / ring.lobes / ring.copies;
  return (
    <g key={key} opacity={ring.opacity ?? 1}>
      <path id={id} d={wavyCircle(ring.radius, ring.amp, ring.lobes, ring.amp2, ring.lobes2)} />
      {Array.from({ length: ring.copies - 1 }).map((_, index) => (
        <use key={index} href={`#${id}`} transform={`rotate(${round(step * (index + 1))})`} />
      ))}
    </g>
  );
}

// Kinare ki "minute track": ghari ke dial jaisi bareek lakeerein.
function ticks(inner: number, outer: number, count: number): string {
  let d = "";
  for (let index = 0; index < count; index += 1) {
    const theta = (index / count) * TAU;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    d += `M${round(inner * cos)} ${round(inner * sin)}L${round(outer * cos)} ${round(outer * sin)}`;
  }
  return d;
}

// Layout mein ek dafa: chhupa hua <svg> jis mein tamam naqsh <symbol> hain.
export function GuillocheDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
      <defs>
        <symbol id="kq-rosette" viewBox="-100 -100 200 200">
          <g fill="none" stroke="currentColor" strokeWidth="0.32" strokeLinejoin="round">
            {ROSETTE_RINGS.map((ring, index) => ringMarkup(ring, `r${index}`))}
            <circle r="98.5" strokeWidth="0.3" />
            <circle r="96" strokeWidth="0.2" />
            <path d={ticks(96, 98.5, 180)} strokeWidth="0.22" />
            <circle r="14" strokeWidth="0.3" />
          </g>
        </symbol>
        <symbol id="kq-rosette-sm" viewBox="-100 -100 200 200">
          <g fill="none" stroke="currentColor" strokeWidth="0.5" strokeLinejoin="round">
            {ringMarkup({ radius: 80, amp: 12, lobes: 18, copies: 6 }, "s0")}
            {ringMarkup({ radius: 52, amp: 12, lobes: 12, copies: 6 }, "s1")}
            <circle r="97" strokeWidth="0.45" />
            <path d={ticks(93, 97, 90)} strokeWidth="0.35" />
          </g>
        </symbol>
        {/* Mohr: lehrdar kinara, sunehri rang, gird ki tehreer ka raasta */}
        <symbol id="kq-seal-edge" viewBox="-100 -100 200 200">
          <path d={wavyCircle(92, 5.5, 28, 0, 0, 12)} />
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

// Bara phool (pas-manzar). Rang `className` ke text-* se (currentColor).
export function Rosette({ className = "", small = false, style }: { className?: string; small?: boolean; style?: CSSProperties }) {
  return (
    <svg viewBox="-100 -100 200 200" className={className} style={style} aria-hidden focusable="false">
      <use href={small ? "#kq-rosette-sm" : "#kq-rosette"} x="-100" y="-100" width="200" height="200" />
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
