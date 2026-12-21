// Kabiliq ka nishan (2026-12-20 se): gol kinaron wala navy → teal tile, safed "K",
// aur upar kone par sunehri "tasdeeq shuda" nishan (✓). 40 × 40 ki ikai mein — favicon
// (public/kabiliq-icon.svg), PNG icons, share image aur certificate (canvas) sab
// yahi paimaish istemal karte hain.
export const LOGO_TILE = { x: 2.5, y: 2.5, size: 35, radius: 10.5 };
export const LOGO_K_PATH = "M13 12 V28.5 M13 21 L23 12.5 M16.4 18.1 L24.5 28.5";
export const LOGO_BADGE = { cx: 31, cy: 9, ring: 6.3, radius: 4.9 };
export const LOGO_CHECK_PATH = "M28.5 9.1 L30.3 10.9 L33.5 7.3";
export const LOGO_COLORS = { from: "#0B1F3A", to: "#0F766E", gold: "#E0A82E" };

export default function Logo({ className = "h-9 w-9", title = "Kabiliq" }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} role="img" aria-label={title}>
      <defs>
        <linearGradient id="kq-logo-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={LOGO_COLORS.from} />
          <stop offset="1" stopColor={LOGO_COLORS.to} />
        </linearGradient>
      </defs>
      <rect x={LOGO_TILE.x} y={LOGO_TILE.y} width={LOGO_TILE.size} height={LOGO_TILE.size} rx={LOGO_TILE.radius} fill="url(#kq-logo-gradient)" />
      {/* Gehre pas-manzar par tile ka kinara nazar aaye */}
      <rect x={LOGO_TILE.x + 0.4} y={LOGO_TILE.y + 0.4} width={LOGO_TILE.size - 0.8} height={LOGO_TILE.size - 0.8} rx={LOGO_TILE.radius - 0.4} fill="none" stroke="#fff" strokeOpacity="0.22" strokeWidth="0.8" />
      <path d={LOGO_K_PATH} stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx={LOGO_BADGE.cx} cy={LOGO_BADGE.cy} r={LOGO_BADGE.ring} fill="#fff" />
      <circle cx={LOGO_BADGE.cx} cy={LOGO_BADGE.cy} r={LOGO_BADGE.radius} fill={LOGO_COLORS.gold} />
      <path d={LOGO_CHECK_PATH} stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

// tone "light": gehre (navy) pas-manzar par safed naam.
export function Wordmark({ tagline, tone = "dark" }: { tagline?: string; tone?: "dark" | "light" }) {
  return (
    <span className="flex items-center gap-2.5" dir="ltr">
      <Logo />
      <span className="flex flex-col leading-none">
        <span
          className={`font-[family-name:var(--font-inter)] text-[1.4rem] font-bold tracking-tight ${
            tone === "light" ? "text-white" : "text-[#0B1F3A]"
          }`}
        >
          Kabiliq
        </span>
        {tagline && (
          <span className={`mt-1 hidden whitespace-nowrap text-[0.68rem] font-medium xl:block ${tone === "light" ? "text-slate-400" : "text-slate-500"}`}>
            {tagline}
          </span>
        )}
      </span>
    </span>
  );
}
