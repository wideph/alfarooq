// Portal ke class strings — "use client" ke baghair, taa ke server pages bhi
// import kar sakein (client file se import karne par ye function ban jaate hain).

// Page ka andar ka hissa (chaurai + kinaron ka faasla) — har section isi se.
export const WRAP = "mx-auto w-full max-w-[78rem] px-5 sm:px-8";

// Bunyadi button (roshan pas-manzar par): brand ka navy → teal (kq-btn-brand, css.ts).
export const primaryLinkClass =
  "kq-btn-brand inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 py-3 text-base font-semibold text-white";

export const secondaryLinkClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#D8D0BC] bg-white px-7 py-3 text-base font-semibold text-[#0B1F3A] transition hover:border-[#B5A98C] hover:bg-[#FBF9F4] active:scale-[.985]";

// Sunehri button (gehre pas-manzar par sab se ahem qadam).
export const goldLinkClass =
  "kq-btn-gold inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 py-3 text-base font-bold";

// Gehre (ink) pas-manzar par.
export const onDarkPrimaryLinkClass = goldLinkClass;

export const onDarkSecondaryLinkClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/[0.04] px-7 py-3 text-base font-semibold text-white transition hover:border-white/50 hover:bg-white/10 active:scale-[.985]";

export const inputClass =
  "block min-h-12 w-full rounded-xl border border-[#D8D0BC] bg-white px-4 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-[#B5A98C] focus:border-teal-600 focus:ring-4 focus:ring-teal-100 disabled:bg-[#F6F3EC] disabled:text-slate-400";

// Safed card (halka saya, kaghaz jaisi bareek lakeer).
export const cardClass = "kq-shadow rounded-2xl border border-[#E4DDCC] bg-white";
