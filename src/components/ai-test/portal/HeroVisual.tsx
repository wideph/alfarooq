import { Check, Languages } from "lucide-react";
import Logo from "@/components/ai-test/portal/Logo";
import type { Locale } from "@/lib/ai-test/i18n";

// Home ke hero ki tasveer — ek nazar mein poori baat: phone par camera ke saamne test →
// naam ka certificate → "tasdeeq shuda". Sab HTML / CSS (koi tasveer file nahi), size
// container ke mutabiq (cqw) — mobile par bhi wahi tanasub.

type CertificateText = {
  locale: Locale;
  title: string;
  certify: string;
  name: string;
  trade: string;
  level: string;
  issued: string;
  issuedLabel: string;
  numberLabel: string;
};

// QR ka khaka (sajawat): teen konon ke chaukor + bikhre hue khaane.
export function MiniQr({ className }: { className: string }) {
  return (
    <div className={`grid grid-cols-7 ${className}`}>
      {Array.from({ length: 49 }).map((_, index) => {
        const row = Math.floor(index / 7);
        const col = index % 7;
        const corner = (row < 2 && col < 2) || (row < 2 && col > 4) || (row > 4 && col < 2);
        const on = corner || (row * 5 + col * 3 + ((row * col) % 4)) % 3 === 0;
        return <span key={index} className={on ? "rounded-[1px] bg-[#0B1F3A]" : "bg-transparent"} />;
      })}
    </div>
  );
}

// Asal certificate (certificate/draw.ts) ki choti shakl: gehri patti, sunehri mohr, QR, unwan, naam.
function HeroCertificate({ locale, title, certify, name, trade, level, issued, issuedLabel, numberLabel }: CertificateText) {
  const english = locale === "en";
  const [first, ...rest] = title.toUpperCase().split(" ");
  const serif = "font-[family-name:var(--font-cert-serif)]";
  const display = "font-[family-name:var(--font-cert-display)]";
  return (
    <div className="kq-shadow-lg relative flex aspect-[1754/1240] overflow-hidden rounded-[1.6cqw] bg-[#FFFEFA] ring-1 ring-[#B8892B]/60 [container-type:inline-size]">
      {/* Gehri patti */}
      <div className="relative flex w-[24.5%] shrink-0 flex-col items-center justify-between bg-gradient-to-b from-[#0B1F3A] via-[#0A2742] to-[#081A31] py-[5cqw] text-white">
        <div className="kq-pattern absolute inset-0 opacity-[0.14]" />
        <div className="relative flex flex-col items-center gap-[1cqw]">
          <Logo className="h-[6.4cqw] w-[6.4cqw]" />
          <span className={`${display} text-[2.1cqw] font-bold tracking-[0.32em] text-white`} dir="ltr">
            KABILIQ
          </span>
        </div>
        <div className="relative grid h-[13.5cqw] w-[13.5cqw] place-items-center rounded-full bg-gradient-to-br from-[#F0D58A] via-[#C99A36] to-[#8A6118] shadow-lg shadow-black/40">
          <span className="grid h-[84%] w-[84%] place-items-center rounded-full bg-[#0A2038] ring-1 ring-[#E9C46A]">
            <span className="grid h-[68%] w-[68%] place-items-center rounded-full bg-gradient-to-br from-[#F7E3A1] via-[#C99A36] to-[#8A6118]">
              <Check className="h-[58%] w-[58%] text-white" strokeWidth={3.5} />
            </span>
          </span>
        </div>
        <MiniQr className="relative h-[11cqw] w-[11cqw] gap-px rounded-[1cqw] bg-white p-[1cqw] shadow-lg shadow-black/40" />
      </div>
      {/* Kaghaz */}
      <div className="relative flex flex-1 flex-col items-center px-[5cqw] pb-[4.5cqw] pt-[5.5cqw] text-center">
        <div className="pointer-events-none absolute inset-[3.2cqw] rounded-[0.4cqw] border border-[#0B1F3A]/70" />
        <div className="pointer-events-none absolute inset-[4.4cqw] rounded-[0.3cqw] border border-[#B8892B]/70" />
        {english ? (
          <>
            <p className={`${display} text-[6.3cqw] font-bold leading-none tracking-[0.1em] text-[#0B1F3A]`}>{first}</p>
            <p className={`${display} mt-[1cqw] text-[2.1cqw] font-bold leading-none tracking-[0.42em] text-[#9C6F1E]`}>{rest.join(" ")}</p>
          </>
        ) : (
          <p className="kq-display text-[5.4cqw] text-[#0B1F3A]" style={{ lineHeight: 1.5 }}>
            {title}
          </p>
        )}
        <div className="mt-[1.6cqw] flex w-[38%] items-center gap-[1cqw] text-[#B8892B]">
          <span className="h-px flex-1 bg-current" />
          <span className="h-[1cqw] w-[1cqw] rotate-45 bg-current" />
          <span className="h-px flex-1 bg-current" />
        </div>
        <p className={`mt-[1.6cqw] text-[2cqw] italic text-slate-600 ${english ? serif : ""}`}>{certify}</p>
        <p
          className={english ? `${serif} mt-[0.4cqw] text-[7cqw] font-bold italic leading-tight text-[#0B1F3A]` : "kq-display mt-[0.4cqw] text-[6.2cqw] text-[#0B1F3A]"}
          style={english ? undefined : { lineHeight: 1.55 }}
        >
          {name}
        </p>
        <div className="h-[0.3cqw] w-[46%] rounded-full bg-gradient-to-r from-transparent via-[#B8892B] to-transparent" />
        <p
          className={english ? `${serif} mt-[2cqw] text-[3.7cqw] font-bold leading-tight text-[#0F5F59]` : "kq-display mt-[1.4cqw] text-[3.4cqw] text-[#0F5F59]"}
          style={english ? undefined : { lineHeight: 1.6 }}
        >
          {trade}
        </p>
        <span className="mt-[1.4cqw] rounded-full bg-[#0B1F3A] px-[2.4cqw] py-[0.6cqw] text-[1.7cqw] font-bold text-[#F7E3A1] ring-1 ring-inset ring-[#E9C46A]/70">
          {level}
        </span>
        <div className="mt-auto flex w-full items-end justify-between gap-[2cqw] px-[1cqw]">
          <div className="w-[30%]">
            <p className="text-[1.9cqw] font-bold text-[#0B1F3A]">{issued}</p>
            <div className="my-[0.5cqw] h-px bg-[#0B1F3A]/50" />
            <p className="text-[1.25cqw] font-semibold uppercase tracking-wider text-slate-500 rtl:tracking-normal">{issuedLabel}</p>
          </div>
          <div className="grid h-[8.5cqw] w-[8.5cqw] -rotate-6 place-items-center rounded-full border-[0.35cqw] border-[#0B1F3A]/85">
            <span className="grid h-[82%] w-[82%] place-items-center rounded-full border border-[#0B1F3A]/70 font-[family-name:var(--font-inter)] text-[3.2cqw] font-black leading-none text-[#0B1F3A]">
              K
            </span>
          </div>
          <div className="w-[30%]">
            <p className="font-mono text-[1.55cqw] font-bold text-[#0B1F3A]" dir="ltr">
              KQ-7F3K-9M2P-4XQA
            </p>
            <div className="my-[0.5cqw] h-px bg-[#0B1F3A]/50" />
            <p className="text-[1.25cqw] font-semibold uppercase tracking-wider text-slate-500 rtl:tracking-normal">{numberLabel}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Phone par test: upar camera (chehra + REC), neeche sawal aur chaar jawab — matn ki jagah
// lakeerein (har zaban mein wahi).
function HeroPhone({ rec }: { rec: string }) {
  const widths = [58, 72, 46, 64];
  return (
    <div className="rotate-[5deg] rounded-[14%/6.6%] bg-[#0B1F3A] p-[4.5%] shadow-2xl shadow-slate-900/40 ring-1 ring-white/20 rtl:-rotate-[5deg] [container-type:inline-size]">
      <div className="flex aspect-[9/18.6] flex-col overflow-hidden rounded-[11%/5.2%] bg-[#F4F7FB]">
        <div className="relative h-[35%] shrink-0 overflow-hidden bg-gradient-to-br from-[#12305a] to-[#0F766E]">
          <span className="absolute left-1/2 top-[20%] aspect-square w-[30%] -translate-x-1/2 rounded-full bg-white/40" />
          <span className="absolute bottom-[-20%] left-1/2 h-[54%] w-[68%] -translate-x-1/2 rounded-t-full bg-white/30" />
          <span
            className="absolute start-[7%] top-[9%] flex items-center gap-[3cqw] rounded-full bg-black/55 px-[5cqw] py-[2cqw] text-[6.4cqw] font-bold leading-none text-white"
            dir="ltr"
          >
            <i className="kq-pulse h-[5cqw] w-[5cqw] rounded-full bg-red-500" />
            {rec}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-[4.4cqw] p-[7.5cqw]">
          <div className="h-[2.6cqw] rounded-full bg-slate-200">
            <div className="h-full w-[46%] rounded-full bg-teal-600" />
          </div>
          <div className="space-y-[2.6cqw]">
            <div className="h-[3.6cqw] w-full rounded-full bg-[#0B1F3A]/85" />
            <div className="h-[3.6cqw] w-[70%] rounded-full bg-[#0B1F3A]/85" />
          </div>
          <div className="space-y-[3cqw]">
            {["A", "B", "C", "D"].map((letter, index) => {
              const selected = index === 1;
              return (
                <div
                  key={letter}
                  className={`flex items-center gap-[4cqw] rounded-[4.5cqw] border-[0.7cqw] p-[3cqw] ${selected ? "border-teal-600 bg-teal-50" : "border-slate-200 bg-white"}`}
                >
                  <span
                    className={`grid h-[9cqw] w-[9cqw] shrink-0 place-items-center rounded-[2.6cqw] font-[family-name:var(--font-inter)] text-[5.2cqw] font-bold leading-none ${
                      selected ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {letter}
                  </span>
                  <span className={`h-[3cqw] rounded-full ${selected ? "bg-teal-700/60" : "bg-slate-300"}`} style={{ width: `${widths[index]}%` }} />
                </div>
              );
            })}
          </div>
          <div className="mt-auto h-[11cqw] rounded-full bg-gradient-to-r from-[#0B1F3A] to-[#0F766E]" />
        </div>
      </div>
    </div>
  );
}

export default function HeroVisual({ verified, rec, ...certificate }: CertificateText & { verified: string; rec: string }) {
  return (
    <div className="kq-rise kq-delay-3 relative mx-auto w-full max-w-[38rem]" aria-hidden>
      <div className="relative aspect-[100/80]">
        <div className="absolute inset-[5%] rounded-[40%] bg-gradient-to-br from-teal-300/50 via-sky-200/30 to-amber-200/45 blur-3xl" />
        {/* Certificate (peeche ek aur safha) */}
        <div className="kq-float absolute start-0 top-[3%] w-[91%]">
          <div className="absolute inset-0 translate-x-[2.6%] translate-y-[4.5%] rotate-[2.5deg] rounded-xl bg-white/80 shadow-lg shadow-slate-900/10 ring-1 ring-slate-900/10 rtl:-translate-x-[2.6%] rtl:-rotate-[2.5deg]" />
          <div className="relative -rotate-[1.6deg] rtl:rotate-[1.6deg]">
            <HeroCertificate {...certificate} />
          </div>
        </div>
        {/* Phone */}
        <div className="kq-float-slow absolute bottom-0 end-[-1.5%] w-[25%]">
          <HeroPhone rec={rec} />
        </div>
        {/* Nishan */}
        <div className="kq-float-slow absolute end-[7%] top-[-3%] flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-xs font-bold text-[#0B1F3A] shadow-xl shadow-slate-900/15 ring-1 ring-slate-900/5 sm:px-3.5 sm:py-2.5 sm:text-sm">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-500 text-white sm:h-7 sm:w-7">
            <Check className="h-4 w-4" strokeWidth={3} />
          </span>
          {verified}
        </div>
        <div className="absolute bottom-[3%] start-[2%] flex items-center gap-1.5 rounded-2xl bg-white px-3 py-2 text-[0.7rem] font-bold text-[#0B1F3A] shadow-xl shadow-slate-900/15 ring-1 ring-slate-900/5 sm:gap-2 sm:px-3.5 sm:py-2.5 sm:text-sm">
          <Languages className="h-4 w-4 shrink-0 text-teal-700" />
          <span lang="ur">اردو</span>
          <span className="text-slate-300">·</span>
          <span lang="en" dir="ltr">
            English
          </span>
          <span className="text-slate-300">·</span>
          <span lang="ar">العربية</span>
        </div>
      </div>
    </div>
  );
}
