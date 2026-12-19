// Kabiliq ka nishan: chhe-kona (hexagon) + "K" + sunehri nuqta. Certificate
// (canvas) aur share image bhi yahi paths istemal karte hain.
export const LOGO_HEX_PATH = "M20 2 L36 11 V29 L20 38 L4 29 V11 Z";
export const LOGO_K_PATH = "M15 12 V28 M15 20.5 L25.5 12 M18.2 18.4 L26.5 28";

export default function Logo({ className = "h-9 w-9", title = "Kabiliq" }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} role="img" aria-label={title}>
      <defs>
        <linearGradient id="kq-logo-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0F766E" />
          <stop offset="1" stopColor="#0B1F3A" />
        </linearGradient>
      </defs>
      <path d={LOGO_HEX_PATH} fill="url(#kq-logo-gradient)" />
      <path d={LOGO_K_PATH} stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="29" cy="12.5" r="2.3" fill="#F5C451" />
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
          <span className={`mt-1 hidden text-[0.68rem] font-medium sm:block ${tone === "light" ? "text-slate-300" : "text-slate-500"}`}>
            {tagline}
          </span>
        )}
      </span>
    </span>
  );
}
