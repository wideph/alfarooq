// Kabiliq portal ka design system (docs/ai-test-module/03_SEO_DESIGN.md §7 — "security document" andaaz).
// Ye styles layout mein ek <style> tag se aate hain — Tailwind ki layers se bahar, is liye
// utilities par ghalib (kq-display ke saath text-* chalta hai, leading-* nahi). Layout hat-te
// hi ye bhi hat jate hain (main website ke widgets wala qaida wapas).
//
// Rang:  ink (gehra neela-siyah) · navy (brand) · teal (tasdeeq) · gold (mohr / foil) · paper (haathi-daant kaghaz).
// Khat:  English surkhi = Cormorant Garamond (sanad wala), labels = Cinzel / mono; Urdu = Nastaliq; Arabic = Kufi.
// Naqsh: guilloche (portal/guilloche.tsx) — bareek lakeeron ke phool aur lehrein, jaise currency note par.

// Lehron ki guth (sanad ke kinare jaisi): 6 lehrein, aadhi aadhi lehr ke farq se.
const braid = (stroke: string) => {
  const wave = (phase: number, opacity: number) => {
    let d = "";
    for (let x = 0; x <= 120; x += 5) {
      const y = 14 + 9 * Math.sin((x / 120) * Math.PI * 2 + phase);
      d += `${x === 0 ? "M" : "L"}${x} ${Math.round(y * 100) / 100}`;
    }
    return `<path d='${d}' opacity='${opacity}'/>`;
  };
  const paths = [0, 1, 2, 3, 4, 5].map((index) => wave((index * Math.PI) / 3, index % 2 ? 0.55 : 1)).join("");
  return encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='28' viewBox='0 0 120 28'><g fill='none' stroke='${stroke}' stroke-width='.7'>${paths}</g></svg>`
  );
};

// Pas-manzar ka halka naqsh (poore hisse par): do satron ki lehrein.
const wave = (stroke: string) =>
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='200' height='96' viewBox='0 0 200 96'><g fill='none' stroke='${stroke}' stroke-width='1'><path d='M0 24C33 0 67 0 100 24S167 48 200 24'/><path d='M0 24C33 48 67 48 100 24S167 0 200 24' opacity='.6'/><path d='M-100 72C-67 48-33 48 0 72S67 96 100 72S167 48 200 72'/><path d='M-100 72C-67 96-33 96 0 72S67 48 100 72S167 96 200 72' opacity='.6'/></g></svg>`
  );

// Kaghaz ka dana (halka sa shor) — sirf gehre hisson par, bohat madham.
const GRAIN = encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0'/></filter><rect width='160' height='160' filter='url(#n)'/></svg>"
);

const GOLD = "linear-gradient(100deg,#F8EBBE 0%,#E4BB57 22%,#FFF6D2 42%,#D2A03A 62%,#F3DC96 82%,#E4BB57 100%)";

export const PORTAL_CSS = `[data-site-chrome]{display:none!important}
.kq-root{--kq-ink:#06111F;--kq-ink-2:#0A1B30;--kq-navy:#0B1F3A;--kq-teal:#0F766E;--kq-mint:#5EEAD4;--kq-gold:#E3B755;--kq-gold-deep:#A9791F;--kq-paper:#FAF8F3;--kq-paper-2:#F2EDE1;--kq-line:#E4DDCC;--kq-dir:1;font-family:var(--font-inter),system-ui,sans-serif;line-height:1.65;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;background:var(--kq-paper);color:#0F1B2D;overflow-x:clip}
.kq-root[dir=rtl]{--kq-dir:-1}
.kq-root:is([data-locale=ur],[data-locale=ar]){font-family:var(--font-urdu-sans),var(--font-inter),system-ui,sans-serif;line-height:1.9;letter-spacing:0}
.kq-root ::selection{background:#F3DC96;color:#0B1F3A}
.kq-root :focus-visible{outline:2px solid #14b8a6;outline-offset:3px;border-radius:.5rem}
.kq-root .kq-no-ring:focus-visible{outline:none}
.kq-root [id]{scroll-margin-top:5.5rem}
.kq-display{font-weight:700;letter-spacing:-.012em;line-height:1.04;text-wrap:balance}
.kq-root[data-locale=en] .kq-display{font-family:var(--font-cert-serif),Georgia,"Times New Roman",serif;font-weight:700}
.kq-root[data-locale=ar] .kq-display{font-family:var(--font-kq-kufi),var(--font-urdu-sans),sans-serif;letter-spacing:0;line-height:1.45}
.kq-root[data-locale=ur] .kq-display{font-family:var(--font-kq-nastaliq),var(--font-urdu-nastaliq),serif;font-weight:700;letter-spacing:0;line-height:1.9}
.kq-h1{font-size:clamp(2.7rem,min(5.4vw,11.6vh),5rem)}
.kq-hpage{font-size:clamp(2.3rem,min(4vw,9vh),3.75rem)}
.kq-h2{font-size:clamp(2.05rem,min(3.3vw,7.6vh),3.1rem)}
.kq-h3{font-size:clamp(1.4rem,.7vw + 1.15rem,1.7rem);line-height:1.12}
.kq-htitle{font-size:clamp(1.55rem,.8vw + 1.3rem,1.95rem);line-height:1.1}
.kq-root[data-locale=ur] .kq-htitle{font-size:clamp(1.25rem,.5vw + 1.1rem,1.5rem);line-height:1.9}
.kq-root[data-locale=ar] .kq-htitle{font-size:clamp(1.3rem,.5vw + 1.15rem,1.6rem);line-height:1.5}
.kq-root[data-locale=ur] .kq-h1{font-size:clamp(1.95rem,min(3.4vw,7.5vh),3.2rem);line-height:1.8}
.kq-root[data-locale=ur] .kq-hpage{font-size:clamp(1.7rem,min(2.6vw,6vh),2.5rem)}
.kq-root[data-locale=ur] .kq-h2{font-size:clamp(1.55rem,min(2.2vw,5.4vh),2.15rem)}
.kq-root[data-locale=ur] .kq-h3{font-size:clamp(1.12rem,.4vw + 1rem,1.3rem);font-weight:600;line-height:2}
.kq-root[data-locale=ar] .kq-h1{font-size:clamp(1.95rem,min(3.6vw,8vh),3.3rem);line-height:1.32}
.kq-root[data-locale=ar] .kq-hpage{font-size:clamp(1.75rem,min(2.8vw,6.4vh),2.6rem)}
.kq-root[data-locale=ar] .kq-h2{font-size:clamp(1.6rem,min(2.4vw,5.6vh),2.3rem)}
.kq-root[data-locale=ar] .kq-h3{font-size:clamp(1.1rem,.4vw + 1rem,1.3rem);line-height:1.6}
.kq-lead{font-size:clamp(1.02rem,.35vw + .95rem,1.16rem);line-height:1.65;text-wrap:pretty}
.kq-prose{text-wrap:pretty}
.kq-root[data-locale=ur] :is(.kq-prose,.kq-lead){font-family:var(--font-kq-nastaliq),var(--font-urdu-nastaliq),serif;line-height:2.2;word-spacing:.06em}
.kq-root[data-locale=ur] .kq-lead{font-size:clamp(.98rem,.3vw + .92rem,1.1rem)}
.kq-root[data-locale=ur] .kq-prose{font-size:1.02em}
.kq-root[data-locale=ar] :is(.kq-prose,.kq-lead){line-height:2}
.kq-num{font-family:var(--font-cert-serif),Georgia,serif;font-variant-numeric:lining-nums tabular-nums;font-weight:700;letter-spacing:-.02em}
.kq-mono{font-family:var(--font-kq-mono),ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.02em}
.kq-eyebrow{display:inline-flex;align-items:center;gap:.7rem;font-family:var(--font-kq-mono),ui-monospace,Consolas,monospace;font-size:.72rem;font-weight:500;letter-spacing:.24em;text-transform:uppercase}
.kq-root:is([data-locale=ur],[data-locale=ar]) .kq-eyebrow{font-family:inherit;font-size:.93rem;font-weight:600;letter-spacing:0;text-transform:none}
.kq-eyebrow::before{content:"";width:.5rem;height:.5rem;transform:rotate(45deg);background:currentColor;opacity:.85;flex:none}
.kq-label{display:block;font-family:var(--font-kq-mono),ui-monospace,Consolas,monospace;font-size:.68rem;font-weight:500;letter-spacing:.2em;text-transform:uppercase;line-height:1.5}
.kq-root:is([data-locale=ur],[data-locale=ar]) .kq-label{font-family:inherit;font-size:.88rem;font-weight:700;letter-spacing:0;text-transform:none;line-height:1.7}
.kq-gold-text{background-image:${GOLD};background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;animation:kq-foil 9s linear infinite;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.kq-root[data-locale=ur] .kq-gold-text{padding-block:.5em;margin-block:-.5em}
.kq-ink{position:relative;isolation:isolate;color:#fff;background-color:var(--kq-ink);background-image:radial-gradient(62rem 38rem at calc(50% + var(--kq-dir)*38%) -12%,rgba(15,118,110,.34),transparent 62%),radial-gradient(46rem 32rem at calc(50% - var(--kq-dir)*58%) 112%,rgba(227,183,85,.11),transparent 60%),linear-gradient(180deg,#06111F 0%,#0A1D33 100%)}
.kq-ink::after{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background-image:url("data:image/svg+xml,${GRAIN}");opacity:.05;mix-blend-mode:overlay}
.kq-paper{background:var(--kq-paper)}
.kq-paper-2{background:var(--kq-paper-2)}
.kq-hairline{border-color:var(--kq-line)}
.kq-pattern{background-image:url("data:image/svg+xml,${wave("#fff")}");background-size:200px 96px}
.kq-pattern-ink{background-image:url("data:image/svg+xml,${wave("#0B1F3A")}");background-size:200px 96px}
.kq-braid{height:28px;background:url("data:image/svg+xml,${braid("#E3B755")}") repeat-x center/120px 28px}
.kq-braid-ink{height:28px;background:url("data:image/svg+xml,${braid("#0B1F3A")}") repeat-x center/120px 28px}
.kq-dots{background-image:radial-gradient(rgba(11,31,58,.16) 1px,transparent 1.4px);background-size:22px 22px}
.kq-microtext{font-family:var(--font-inter),system-ui,sans-serif;font-size:6.5px;line-height:1;font-weight:600;letter-spacing:.42em;white-space:nowrap;overflow:hidden;text-transform:uppercase;user-select:none;pointer-events:none}
.kq-marks{position:relative}
.kq-marks::before{content:"";position:absolute;inset:.6rem;pointer-events:none;--m:var(--kq-mark,rgba(169,121,31,.55));background:linear-gradient(var(--m),var(--m)) left top/.8rem 1px no-repeat,linear-gradient(var(--m),var(--m)) left top/1px .8rem no-repeat,linear-gradient(var(--m),var(--m)) right top/.8rem 1px no-repeat,linear-gradient(var(--m),var(--m)) right top/1px .8rem no-repeat,linear-gradient(var(--m),var(--m)) left bottom/.8rem 1px no-repeat,linear-gradient(var(--m),var(--m)) left bottom/1px .8rem no-repeat,linear-gradient(var(--m),var(--m)) right bottom/.8rem 1px no-repeat,linear-gradient(var(--m),var(--m)) right bottom/1px .8rem no-repeat}
.kq-shadow{box-shadow:0 1px 2px rgba(11,31,58,.04),0 16px 36px -22px rgba(11,31,58,.22)}
.kq-shadow-lg{box-shadow:0 2px 6px rgba(11,31,58,.06),0 40px 80px -36px rgba(4,12,26,.55)}
.kq-btn-brand{background-image:linear-gradient(100deg,#0B1F3A 0%,#0C3A53 46%,#0F766E 100%);background-size:180% 100%;background-position:0 0;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 12px 26px -14px rgba(11,31,58,.7);transition:background-position .45s ease,transform .15s ease,box-shadow .2s ease}
.kq-btn-brand:hover{background-position:100% 0;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 16px 30px -14px rgba(15,118,110,.8)}
.kq-btn-brand:active{transform:scale(.985)}
.kq-btn-brand:disabled{opacity:.6;cursor:not-allowed;transform:none}
.kq-btn-gold{position:relative;overflow:hidden;color:#0B1F3A;background-image:linear-gradient(180deg,#FBEFC6 0%,#EBC867 48%,#D9A93F 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.75),inset 0 -1px 0 rgba(120,80,10,.25),0 14px 30px -12px rgba(227,183,85,.55);transition:transform .15s ease,box-shadow .2s ease,filter .2s ease}
.kq-btn-gold::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.7) 50%,transparent 65%);transform:translateX(calc(var(--kq-dir)*-130%));transition:transform .7s ease}
.kq-btn-gold:hover{filter:saturate(1.08);box-shadow:inset 0 1px 0 rgba(255,255,255,.8),inset 0 -1px 0 rgba(120,80,10,.25),0 18px 36px -12px rgba(227,183,85,.7)}
.kq-btn-gold:hover::after{transform:translateX(calc(var(--kq-dir)*130%))}
.kq-btn-gold:active{transform:scale(.985)}
.kq-link{font-weight:600;color:#0F766E;text-underline-offset:.3em}
.kq-link:hover{text-decoration:underline}
@keyframes kq-rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes kq-fade{from{opacity:0}to{opacity:1}}
@keyframes kq-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
@keyframes kq-spin{to{transform:rotate(360deg)}}
@keyframes kq-foil{to{background-position:-220% 0}}
@keyframes kq-sheen{0%,62%{transform:translateX(calc(var(--kq-dir)*-140%))}88%,100%{transform:translateX(calc(var(--kq-dir)*140%))}}
@keyframes kq-stamp{0%{opacity:0;transform:scale(2.1) rotate(-18deg)}55%{opacity:1;transform:scale(.94) rotate(-2deg)}75%{transform:scale(1.03) rotate(1deg)}100%{opacity:1;transform:none}}
@keyframes kq-ripple{0%{opacity:.55;transform:scale(.8)}100%{opacity:0;transform:scale(1.7)}}
@keyframes kq-land{from{opacity:0;transform:translateY(38px) rotateX(16deg) scale(.96)}to{opacity:1;transform:none}}
@keyframes kq-ticker{to{transform:translateX(calc(var(--kq-dir)*-50%))}}
@keyframes kq-bar{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}
@keyframes kq-scan{0%,100%{transform:translateY(-10%);opacity:0}12%,88%{opacity:1}50%{transform:translateY(110%)}}
@keyframes kq-header{from{box-shadow:0 0 0 0 rgba(0,0,0,0)}to{box-shadow:0 18px 34px -22px rgba(0,0,0,.6)}}
@keyframes kq-dock{from{opacity:0;transform:translateY(130%)}to{opacity:1;transform:none}}
@keyframes kq-sheet{from{opacity:0;transform:translateY(-8px) scale(.985)}to{opacity:1;transform:none}}
@keyframes kq-pulse{0%,100%{opacity:1}50%{opacity:.35}}
.kq-rise{animation:kq-rise .8s cubic-bezier(.2,.7,.2,1) both}
.kq-fade{animation:kq-fade 1.2s ease both}
.kq-delay-1{animation-delay:.08s}.kq-delay-2{animation-delay:.16s}.kq-delay-3{animation-delay:.24s}.kq-delay-4{animation-delay:.34s}.kq-delay-5{animation-delay:.46s}
.kq-float{animation:kq-float 7s ease-in-out infinite}
.kq-float-slow{animation:kq-float 9s ease-in-out -3s infinite}
.kq-spin-slow{animation:kq-spin 160s linear infinite}
.kq-spin-rev{animation:kq-spin 220s linear infinite reverse}
.kq-land{animation:kq-land 1.1s cubic-bezier(.2,.8,.2,1) .25s both}
.kq-stamp{animation:kq-stamp .7s cubic-bezier(.3,1.3,.5,1) both}
.kq-ripple{animation:kq-ripple 1.4s ease-out both}
.kq-sheen{animation:kq-sheen 7s ease-in-out 2.2s infinite}
.kq-bar{transform-origin:center;animation:kq-bar 1.1s ease-in-out infinite}
.kq-scan{animation:kq-scan 3.6s ease-in-out 2.4s infinite}
.kq-ticker{display:flex;width:max-content;animation:kq-ticker var(--kq-ticker,70s) linear infinite}
.kq-ticker-wrap:hover .kq-ticker{animation-play-state:paused}
.kq-sheet{animation:kq-sheet .22s cubic-bezier(.2,.7,.2,1) both}
.kq-pulse{animation:kq-pulse 1.6s ease-in-out infinite}
.kq-cert3d{transform:perspective(1500px) rotateX(calc(8deg - var(--kq-py,0)*3deg)) rotateY(calc(var(--kq-dir)*-13deg + var(--kq-px,0)*4deg)) rotateZ(calc(var(--kq-dir)*1.6deg));transform-style:preserve-3d;transition:transform .6s cubic-bezier(.2,.7,.2,1);will-change:transform}
.kq-tilt{transform:translate3d(calc(var(--kq-px,0)*var(--kq-depth,10px)),calc(var(--kq-py,0)*var(--kq-depth,10px)),0);transition:transform .5s cubic-bezier(.2,.7,.2,1);will-change:transform}
@supports (animation-timeline:view()){.kq-reveal{animation:kq-rise linear both;animation-timeline:view();animation-range:entry 0% entry 28%}}
@supports (animation-timeline:scroll()){.kq-header{animation:kq-header linear both;animation-timeline:scroll();animation-range:0 140px}.kq-dock{animation:kq-dock linear both;animation-timeline:scroll();animation-range:300px 460px}}
@media (prefers-reduced-motion:reduce){.kq-rise,.kq-fade,.kq-reveal,.kq-float,.kq-float-slow,.kq-sheet,.kq-pulse,.kq-dock,.kq-spin-slow,.kq-spin-rev,.kq-land,.kq-stamp,.kq-ripple,.kq-sheen,.kq-bar,.kq-scan,.kq-ticker,.kq-gold-text{animation:none!important}.kq-ripple{opacity:0}.kq-btn-brand,.kq-btn-gold,.kq-btn-gold::after,.kq-tilt,.kq-cert3d{transition:none}}
.kq-faq summary{list-style:none;cursor:pointer}
.kq-faq summary::-webkit-details-marker{display:none}
.kq-scroll-x{overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.kq-scroll-x::-webkit-scrollbar{display:none}
@media print{.kq-header,.kq-footer,.kq-dock{display:none!important}}`;
