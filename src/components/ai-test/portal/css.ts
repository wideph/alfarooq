// Kabiliq portal ka design system (docs/ai-test-module/03_SEO_DESIGN.md §6).
// Ye styles layout mein ek <style> tag se aate hain — Tailwind ki layers se bahar, is liye
// utilities par ghalib (kq-display ke saath text-* chalta hai, leading-* nahi). Layout hat-te
// hi ye bhi hat jate hain (main website ke widgets wala qaida wapas).

// Pas-manzar ka halka naqsh: lehron ki guth (certificate ke kinare jaisi) — do satrein, aadhi lehr ke farq se.
const wave = (stroke: string) =>
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='200' height='96' viewBox='0 0 200 96'><g fill='none' stroke='${stroke}' stroke-width='1'><path d='M0 24C33 0 67 0 100 24S167 48 200 24'/><path d='M0 24C33 48 67 48 100 24S167 0 200 24' opacity='.6'/><path d='M-100 72C-67 48-33 48 0 72S67 96 100 72S167 48 200 72'/><path d='M-100 72C-67 96-33 96 0 72S67 48 100 72S167 96 200 72' opacity='.6'/></g></svg>`
  );

export const PORTAL_CSS = `[data-site-chrome]{display:none!important}
.kq-root{font-family:var(--font-inter),system-ui,sans-serif;line-height:1.65;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
.kq-root:is([data-locale=ur],[data-locale=ar]){font-family:var(--font-urdu-sans),var(--font-inter),system-ui,sans-serif;line-height:1.9;letter-spacing:0}
.kq-root ::selection{background:#99f6e4;color:#0B1F3A}
.kq-root :focus-visible{outline:2px solid #14b8a6;outline-offset:3px;border-radius:.6rem}
.kq-root [id]{scroll-margin-top:5.5rem}
.kq-display{font-weight:700;letter-spacing:-.028em;line-height:1.12;text-wrap:balance}
.kq-root[data-locale=en] .kq-display{font-family:var(--font-kq-serif),var(--font-urdu-sans),Georgia,serif;font-weight:600;letter-spacing:-.022em;line-height:1.1;font-optical-sizing:auto}
.kq-root[data-locale=ar] .kq-display{font-family:var(--font-kq-kufi),var(--font-urdu-sans),sans-serif;letter-spacing:0;line-height:1.5}
.kq-root[data-locale=ur] .kq-display{font-family:var(--font-kq-nastaliq),var(--font-urdu-nastaliq),serif;font-weight:700;letter-spacing:0;line-height:2}
.kq-h1{font-size:clamp(2.35rem,3.3vw + 1.25rem,4rem)}
.kq-hpage{font-size:clamp(2rem,2.4vw + 1.2rem,3.25rem)}
.kq-h2{font-size:clamp(1.75rem,1.9vw + 1.1rem,2.75rem)}
.kq-h3{font-size:clamp(1.2rem,.55vw + 1.05rem,1.45rem)}
.kq-root[data-locale=ur] .kq-h1{font-size:clamp(2.05rem,2.9vw + 1.15rem,3.55rem)}
.kq-root[data-locale=ur] .kq-hpage{font-size:clamp(1.8rem,2vw + 1.1rem,2.85rem)}
.kq-root[data-locale=ur] .kq-h2{font-size:clamp(1.6rem,1.6vw + 1.05rem,2.45rem)}
.kq-root[data-locale=ur] .kq-h3{font-size:clamp(1.2rem,.45vw + 1.05rem,1.42rem);font-weight:600}
.kq-root[data-locale=ar] .kq-h1{font-size:clamp(2rem,2.9vw + 1.15rem,3.45rem)}
.kq-root[data-locale=ar] .kq-hpage{font-size:clamp(1.8rem,2vw + 1.1rem,2.8rem)}
.kq-lead{font-size:clamp(1.05rem,.45vw + .95rem,1.22rem);line-height:1.7;text-wrap:pretty}
.kq-prose{text-wrap:pretty}
.kq-root[data-locale=ur] :is(.kq-prose,.kq-lead){font-family:var(--font-kq-nastaliq),var(--font-urdu-nastaliq),serif;line-height:2.3;word-spacing:.06em}
.kq-root[data-locale=ur] .kq-prose{font-size:1.05em}
.kq-root[data-locale=ar] :is(.kq-prose,.kq-lead){line-height:2.05}
.kq-num{font-family:var(--font-inter),system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.03em}
.kq-eyebrow{display:inline-flex;align-items:center;gap:.6rem;font-size:.78rem;font-weight:700;letter-spacing:.16em;text-transform:uppercase}
.kq-root:is([data-locale=ur],[data-locale=ar]) .kq-eyebrow{font-size:.95rem;letter-spacing:0;text-transform:none}
.kq-eyebrow::before{content:"";width:1.75rem;height:2px;border-radius:2px;background:currentColor;opacity:.7}
.kq-pattern{background-image:url("data:image/svg+xml,${wave("#fff")}");background-size:200px 96px}
.kq-pattern-ink{background-image:url("data:image/svg+xml,${wave("#0B1F3A")}");background-size:200px 96px}
.kq-dots{background-image:radial-gradient(rgba(11,31,58,.17) 1px,transparent 1.4px);background-size:22px 22px}
.kq-shadow{box-shadow:0 1px 2px rgba(11,31,58,.04),0 14px 34px -18px rgba(11,31,58,.2)}
.kq-shadow-lg{box-shadow:0 2px 6px rgba(11,31,58,.05),0 36px 70px -34px rgba(11,31,58,.42)}
.kq-btn-brand{background-image:linear-gradient(100deg,#0B1F3A 0%,#0C3A53 42%,#0F766E 100%);background-size:170% 100%;background-position:0 0;box-shadow:0 12px 26px -14px rgba(15,118,110,.75);transition:background-position .45s ease,transform .15s ease,box-shadow .2s ease}
.kq-btn-brand:hover{background-position:100% 0;box-shadow:0 16px 30px -14px rgba(15,118,110,.85)}
.kq-btn-brand:active{transform:scale(.985)}
.kq-btn-brand:disabled{opacity:.6;cursor:not-allowed;transform:none}
.kq-link{font-weight:600;color:#0F766E;text-underline-offset:.3em}
.kq-link:hover{text-decoration:underline}
@keyframes kq-rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes kq-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes kq-header{from{box-shadow:0 0 0 0 rgba(11,31,58,0)}to{box-shadow:0 14px 30px -22px rgba(11,31,58,.5)}}
@keyframes kq-dock{from{opacity:0;transform:translateY(130%)}to{opacity:1;transform:none}}
@keyframes kq-sheet{from{opacity:0;transform:translateY(-8px) scale(.985)}to{opacity:1;transform:none}}
@keyframes kq-pulse{0%,100%{opacity:1}50%{opacity:.35}}
.kq-rise{animation:kq-rise .8s cubic-bezier(.2,.7,.2,1) both}
.kq-delay-1{animation-delay:.08s}.kq-delay-2{animation-delay:.16s}.kq-delay-3{animation-delay:.24s}.kq-delay-4{animation-delay:.34s}
.kq-float{animation:kq-float 7s ease-in-out infinite}
.kq-float-slow{animation:kq-float 9s ease-in-out -3s infinite}
.kq-sheet{animation:kq-sheet .22s cubic-bezier(.2,.7,.2,1) both}
.kq-pulse{animation:kq-pulse 1.6s ease-in-out infinite}
@supports (animation-timeline:view()){.kq-reveal{animation:kq-rise linear both;animation-timeline:view();animation-range:entry 0% entry 30%}}
@supports (animation-timeline:scroll()){.kq-header{animation:kq-header linear both;animation-timeline:scroll();animation-range:0 140px}.kq-dock{animation:kq-dock linear both;animation-timeline:scroll();animation-range:300px 460px}}
@media (prefers-reduced-motion:reduce){.kq-rise,.kq-reveal,.kq-float,.kq-float-slow,.kq-sheet,.kq-pulse,.kq-dock{animation:none!important}.kq-btn-brand{transition:none}}
.kq-faq summary{list-style:none;cursor:pointer}
.kq-faq summary::-webkit-details-marker{display:none}
@media print{.kq-header,.kq-footer,.kq-dock{display:none!important}}`;
