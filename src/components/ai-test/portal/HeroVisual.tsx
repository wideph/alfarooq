import { Check, Mic } from "lucide-react";
import Logo from "@/components/ai-test/portal/Logo";
import { Seal } from "@/components/ai-test/portal/guilloche";
import { Parallax } from "@/components/ai-test/portal/Motion";
import type { Locale } from "@/lib/ai-test/i18n";

// Home ke hero ka manzar — ek nazar mein poori baat: phone par camera ke saamne test →
// naam ki sanad → sunehri mohr → "tasdeeq shuda". Sab HTML / CSS / SVG (koi tasveer file nahi),
// size container ke mutabiq (cqw) — mobile par bhi wahi tanasub. Harkat: sanad utarti hai, mohr
// lagti hai, roshni guzarti hai; mouse ke saath halka sa gehrai ka ehsaas (Parallax).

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
export function HeroCertificate({ locale, title, certify, name, trade, level, issued, issuedLabel, numberLabel }: CertificateText) {
  const english = locale === "en";
  const [first, ...rest] = title.toUpperCase().split(" ");
  const serif = "font-[family-name:var(--font-cert-serif)]";
  const display = "font-[family-name:var(--font-cert-display)]";
  return (
    <div className="relative flex aspect-[1754/1240] overflow-hidden rounded-[1.4cqw] bg-[#FFFEFA] ring-1 ring-[#B8892B]/70 [container-type:inline-size]">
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
        <div className="relative overflow-hidden rounded-[1cqw] bg-white p-[1cqw] shadow-lg shadow-black/40">
          <MiniQr className="h-[9cqw] w-[9cqw] gap-px" />
          {/* QR par se guzarti lakeer — "scan ho raha hai" */}
          <span className="kq-scan absolute inset-x-0 top-0 h-[18%] bg-gradient-to-b from-transparent via-teal-400/70 to-transparent" />
        </div>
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
            <p className="kq-mono text-[1.5cqw] font-medium text-[#0B1F3A]" dir="ltr">
              KQ-7F3K-9M2P-4XQA
            </p>
            <div className="my-[0.5cqw] h-px bg-[#0B1F3A]/50" />
            <p className="text-[1.25cqw] font-semibold uppercase tracking-wider text-slate-500 rtl:tracking-normal">{numberLabel}</p>
          </div>
        </div>
      </div>
      {/* Foil ki roshni jo sanad par se guzarti hai */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="kq-sheen absolute inset-y-0 start-0 w-[55%] bg-gradient-to-r from-transparent via-[#FFF3C4]/60 to-transparent" />
      </div>
    </div>
  );
}

// Phone par test: upar camera (chehra + REC), awaz ki lehr, neeche sawal aur chaar jawab — matn ki
// jagah lakeerein (har zaban mein wahi).
function HeroPhone({ rec }: { rec: string }) {
  const widths = [58, 72, 46, 64];
  const bars = [0.5, 0.9, 0.35, 0.75, 1, 0.45, 0.8, 0.55, 0.95, 0.4, 0.7, 0.5];
  return (
    <div className="rounded-[14%/6.6%] bg-[#050B16] p-[4.5%] shadow-2xl shadow-black/60 ring-1 ring-white/25 [container-type:inline-size]">
      <div className="flex aspect-[9/18.4] flex-col overflow-hidden rounded-[11%/5.2%] bg-[#FAF8F3]">
        <div className="relative h-[34%] shrink-0 overflow-hidden bg-gradient-to-br from-[#12305a] to-[#0F766E]">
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
        <div className="flex items-center gap-[3cqw] border-b border-[#E4DDCC] bg-white px-[6cqw] py-[3.4cqw]" dir="ltr">
          <Mic className="h-[7cqw] w-[7cqw] shrink-0 text-teal-700" />
          <div className="flex h-[8cqw] flex-1 items-center gap-[1.6cqw]">
            {bars.map((height, index) => (
              <i
                key={index}
                className="kq-bar w-[2.2cqw] rounded-full bg-teal-600"
                style={{ height: `${Math.round(height * 100)}%`, animationDelay: `${-index * 0.13}s` }}
              />
            ))}
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-[3.8cqw] p-[7cqw]">
          <div className="h-[2.4cqw] rounded-full bg-[#E9E3D4]">
            <div className="h-full w-[46%] rounded-full bg-teal-600" />
          </div>
          <div className="space-y-[2.4cqw]">
            <div className="h-[3.4cqw] w-full rounded-full bg-[#0B1F3A]/85" />
            <div className="h-[3.4cqw] w-[70%] rounded-full bg-[#0B1F3A]/85" />
          </div>
          <div className="space-y-[2.6cqw]">
            {["A", "B", "C", "D"].map((letter, index) => {
              const selected = index === 1;
              return (
                <div
                  key={letter}
                  className={`flex items-center gap-[4cqw] rounded-[4cqw] border-[0.7cqw] p-[2.6cqw] ${selected ? "border-teal-600 bg-teal-50" : "border-[#E4DDCC] bg-white"}`}
                >
                  <span
                    className={`grid h-[8.4cqw] w-[8.4cqw] shrink-0 place-items-center rounded-[2.4cqw] font-[family-name:var(--font-inter)] text-[5cqw] font-bold leading-none ${
                      selected ? "bg-teal-700 text-white" : "bg-[#F2EDE1] text-slate-500"
                    }`}
                  >
                    {letter}
                  </span>
                  <span className={`h-[2.8cqw] rounded-full ${selected ? "bg-teal-700/60" : "bg-slate-300"}`} style={{ width: `${widths[index]}%` }} />
                </div>
              );
            })}
          </div>
          <div className="mt-auto h-[10cqw] rounded-full bg-gradient-to-r from-[#0B1F3A] to-[#0F766E]" />
        </div>
      </div>
    </div>
  );
}

export default function HeroVisual({ verified, rec, ...certificate }: CertificateText & { verified: string; rec: string }) {
  return (
    <Parallax className="relative mx-auto w-full max-w-[35rem] [container-type:inline-size]">
      <div className="relative aspect-[100/77]" aria-hidden>
        {/* Sanad ke peeche halki roshni */}
        <div className="absolute inset-[8%] rounded-[45%] bg-teal-400/20 blur-3xl" />
        {/* Sanad (peeche ek aur safha) */}
        <div className="kq-tilt absolute start-[4%] top-[10%] w-[84%]" style={{ ["--kq-depth" as string]: "8px" }}>
          <div className="kq-float">
            <div className="kq-land">
              <div className="kq-cert3d relative">
                <div className="absolute inset-0 translate-x-[calc(var(--kq-dir)*3.2%)] translate-y-[5%] rounded-[1.4cqw] bg-[#F3EEE2]/70 ring-1 ring-white/20" />
                <div className="relative rounded-[1.4cqw] shadow-[0_3.5cqw_8cqw_-2cqw_rgba(0,0,0,.65)]">
                  <HeroCertificate {...certificate} />
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Sunehri mohr */}
        <div className="kq-tilt absolute end-[-3%] top-[-6%] w-[23%]" style={{ ["--kq-depth" as string]: "16px" }}>
          <div className="kq-stamp relative" style={{ animationDelay: "1.15s" }}>
            <span className="kq-ripple absolute inset-0 rounded-full border-2 border-[#E3B755]" style={{ animationDelay: "1.55s" }} />
            <Seal className="relative w-full drop-shadow-[0_1.6cqw_2.4cqw_rgba(0,0,0,.55)]" />
          </div>
        </div>
        {/* Phone */}
        <div className="kq-tilt absolute bottom-0 start-[-1%] w-[23.5%]" style={{ ["--kq-depth" as string]: "22px" }}>
          <div className="kq-float-slow">
            <div className="kq-rise" style={{ animationDelay: ".75s" }}>
              <div className="rotate-[calc(var(--kq-dir)*-5deg)]">
                <HeroPhone rec={rec} />
              </div>
            </div>
          </div>
        </div>
        {/* Tasdeeq ki parchi */}
        <div className="kq-tilt absolute bottom-[4%] end-[3%]" style={{ ["--kq-depth" as string]: "28px" }}>
          <div
            className="kq-rise flex items-center gap-[1.6cqw] rounded-[1.6cqw] bg-[#FFFEFA] py-[1.3cqw] pe-[2.6cqw] ps-[1.5cqw] shadow-[0_2cqw_4cqw_-1cqw_rgba(0,0,0,.6)] ring-1 ring-[#B8892B]/50"
            style={{ animationDelay: "1.7s" }}
          >
            <span className="grid h-[5cqw] w-[5cqw] shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
              <Check className="h-[62%] w-[62%]" strokeWidth={3.5} />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-[2.5cqw] font-bold leading-tight text-[#0B1F3A]">{verified}</span>
              <span className="kq-mono mt-[0.5cqw] text-[1.75cqw] text-slate-500" dir="ltr">
                KQ-7F3K-9M2P-4XQA
              </span>
            </span>
          </div>
        </div>
      </div>
    </Parallax>
  );
}
