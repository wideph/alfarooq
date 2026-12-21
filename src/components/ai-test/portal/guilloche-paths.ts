// Guilloche (bareek lakeeron ki guth — jaisi currency note / sanad par) ka hisaab. Sirf hisaab: na JSX, na
// database — is liye page (portal/guilloche.tsx), file banane wala script (scripts/kabiliq-guilloche.ts) aur
// test teeno yahin se lete hain.
//
// Bare phool (rosette) ek alag file mein hain — public/kabiliq-guilloche.svg — jo browser ek dafa la kar
// yaad rakh leta hai (har page ke HTML mein ~47 KB dohrane ki jagah). File isi `guillocheSvg()` se banti hai:
//   npx tsx scripts/kabiliq-guilloche.ts
// Naqsh badlein to script dobara chalayein (test yaad dilata hai); address ka `v` khud badal jata hai.

const TAU = Math.PI * 2;
const round = (value: number) => Math.round(value * 100) / 100;

// Lehrdar daira: r(θ) = radius + amp·sin(lobes·θ) + amp2·sin(lobes2·θ)
export function wavyCircle(radius: number, amp: number, lobes: number, amp2 = 0, lobes2 = 0, samples = 14): string {
  const steps = Math.max(lobes, lobes2, 1) * samples;
  let d = "";
  for (let index = 0; index < steps; index += 1) {
    const theta = (index / steps) * TAU;
    const r = radius + amp * Math.sin(lobes * theta) + amp2 * Math.sin(lobes2 * theta);
    d += `${index === 0 ? "M" : "L"}${round(r * Math.cos(theta))} ${round(r * Math.sin(theta))}`;
  }
  return `${d}Z`;
}

// Kinare ki "minute track": ghari ke dial jaisi bareek lakeerein.
export function ticks(inner: number, outer: number, count: number): string {
  let d = "";
  for (let index = 0; index < count; index += 1) {
    const theta = (index / count) * TAU;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    d += `M${round(inner * cos)} ${round(inner * sin)}L${round(outer * cos)} ${round(outer * sin)}`;
  }
  return d;
}

export type Ring = { radius: number; amp: number; lobes: number; copies: number; amp2?: number; lobes2?: number; opacity?: number };

// Har halqa ek lehrdar daira hai jo thora thora ghuma kar kai dafa dohraya jata hai — yahi "guth" banati hai.
// Paimaish: 200 × 200 (markaz 0,0).
export const ROSETTE_RINGS: Ring[] = [
  { radius: 86, amp: 9, lobes: 36, copies: 6, opacity: 0.9 },
  { radius: 68, amp: 11, lobes: 24, copies: 8, amp2: 3, lobes2: 72, opacity: 0.85 },
  { radius: 47, amp: 10, lobes: 16, copies: 8, opacity: 0.8 },
  { radius: 27, amp: 8, lobes: 12, copies: 6, amp2: 2, lobes2: 36, opacity: 0.75 },
];

export const SMALL_RINGS: Ring[] = [
  { radius: 80, amp: 12, lobes: 18, copies: 6 },
  { radius: 52, amp: 12, lobes: 12, copies: 6 },
];

// Mohr ka lehrdar kinara (chhota — page ke andar hi rehta hai).
export const SEAL_EDGE_PATH = wavyCircle(92, 5.5, 28, 0, 0, 8);

function ringSvg(ring: Ring, id: string): string {
  const step = 360 / ring.lobes / ring.copies;
  const copies = Array.from({ length: ring.copies - 1 }, (_, index) => `<use href="#${id}" transform="rotate(${round(step * (index + 1))})"/>`).join("");
  return `<g opacity="${ring.opacity ?? 1}"><path id="${id}" d="${wavyCircle(ring.radius, ring.amp, ring.lobes, ring.amp2, ring.lobes2)}"/>${copies}</g>`;
}

let cached = "";

// public/kabiliq-guilloche.svg ka poora matn: do <symbol> (bara phool, chhota phool); rang `currentColor`.
export function guillocheSvg(): string {
  if (cached) return cached;
  const big = ROSETTE_RINGS.map((ring, index) => ringSvg(ring, `kq-g-r${index}`)).join("");
  const small = SMALL_RINGS.map((ring, index) => ringSvg(ring, `kq-g-s${index}`)).join("");
  cached =
    `<svg xmlns="http://www.w3.org/2000/svg">` +
    `<symbol id="kq-rosette" viewBox="-100 -100 200 200"><g fill="none" stroke="currentColor" stroke-width="0.32" stroke-linejoin="round">` +
    `${big}<circle r="98.5" stroke-width="0.3"/><circle r="96" stroke-width="0.2"/><path d="${ticks(96, 98.5, 180)}" stroke-width="0.22"/><circle r="14" stroke-width="0.3"/></g></symbol>` +
    `<symbol id="kq-rosette-sm" viewBox="-100 -100 200 200"><g fill="none" stroke="currentColor" stroke-width="0.5" stroke-linejoin="round">` +
    `${small}<circle r="97" stroke-width="0.45"/><path d="${ticks(93, 97, 90)}" stroke-width="0.35"/></g></symbol>` +
    `</svg>\n`;
  return cached;
}

// File ka address: matn badle to `v` badal jata hai (browser saal bhar yaad rakhta hai — next.config.ts).
export function guillocheUrl(): string {
  const text = guillocheSvg();
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `/kabiliq-guilloche.svg?v=${(hash >>> 0).toString(36)}`;
}
