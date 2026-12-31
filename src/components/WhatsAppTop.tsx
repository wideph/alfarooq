"use client";

// Public website (home + course details) ke header mein WhatsApp button. Number admin →
// Site Settings → "WhatsApp Number" se aata hai; khali ho to kuch nahi dikhta.

import { forwardRef } from "react";
import { MessageCircle } from "lucide-react";

const PHONE_PATH =
  "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z";

export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
      <path d={PHONE_PATH} fill="currentColor" stroke="none" transform="translate(7.3 7.3) scale(0.39)" />
    </svg>
  );
}

type LinkProps = { href: string; number: string };

const linkProps = { target: "_blank", rel: "noopener noreferrer" } as const;

// Desktop / tablet: header ki line ke andar (koi nayi jagah nahi leta).
export function WhatsAppPill({ href, number }: LinkProps) {
  return (
    <a
      {...linkProps}
      href={href}
      aria-label={`WhatsApp par baat karein: ${number}`}
      title="WhatsApp par chat kholein"
      className="group hidden sm:flex items-center gap-2.5 rounded-full bg-emerald-50/90 pl-1.5 pr-4 py-1.5 ring-1 ring-emerald-200 text-emerald-800 shadow-sm hover:bg-emerald-100 hover:ring-emerald-300 hover:shadow-md hover:shadow-emerald-500/20 transition-all"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white shadow-sm shadow-emerald-600/40 group-hover:scale-105 transition-transform">
        <WhatsAppIcon className="h-5 w-5" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[11px] font-medium text-emerald-700">WhatsApp par baat karein</span>
        <span dir="ltr" className="text-sm font-bold tracking-wide text-emerald-900 tabular-nums">
          {number}
        </span>
      </span>
    </a>
  );
}

// Mobile: header ke andar sirf gol icon — jab oper wali patti (number ke sath) scroll ho kar
// nazar se hat jaye tab dikhta hai, taa ke page ke shuru mein header pehle jaisa hi rahe.
export function WhatsAppRoundButton({ href, number, hidden }: LinkProps & { hidden: boolean }) {
  if (hidden) return null;
  return (
    <a
      {...linkProps}
      href={href}
      aria-label={`WhatsApp par baat karein: ${number}`}
      className="sm:hidden animate-fade-in flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md shadow-emerald-600/30 ring-2 ring-white active:scale-95 transition-transform"
    >
      <WhatsAppIcon className="h-5 w-5" />
    </a>
  );
}

// Mobile: page ke bilkul oper patli patti — scroll par oper chali jati hai, content ke oper nahi aati.
export const WhatsAppStrip = forwardRef<HTMLAnchorElement, LinkProps>(function WhatsAppStrip(
  { href, number },
  ref
) {
  return (
    <a
      {...linkProps}
      ref={ref}
      href={href}
      aria-label={`WhatsApp par baat karein: ${number}`}
      className="sm:hidden flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-700 to-teal-700 px-3 py-1.5 text-white text-[13px] active:brightness-95"
    >
      <WhatsAppIcon className="h-4 w-4 shrink-0" />
      <span className="font-medium max-[339px]:hidden">WhatsApp:</span>
      <span dir="ltr" className="whitespace-nowrap font-bold tracking-wide tabular-nums">
        {number}
      </span>
      <span className="ml-1 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold">
        <MessageCircle className="h-3 w-3" />
        Chat karein
      </span>
    </a>
  );
});
