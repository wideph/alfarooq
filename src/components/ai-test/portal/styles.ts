// Portal ke class strings — "use client" ke baghair, taa ke server pages bhi
// import kar sakein (client file se import karne par ye function ban jaate hain).

// Page ka andar ka hissa (chaurai + kinaron ka faasla) — har section isi se.
export const WRAP = "mx-auto w-full max-w-[76rem] px-5 sm:px-8";

// Bunyadi button: brand ka navy → teal (kq-btn-brand, css.ts).
export const primaryLinkClass =
  "kq-btn-brand inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 py-3 text-base font-semibold text-white";

export const secondaryLinkClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-7 py-3 text-base font-semibold text-[#0B1F3A] transition hover:border-slate-400 hover:bg-slate-50 active:scale-[.985]";

// Gehre (navy) pas-manzar par.
export const onDarkPrimaryLinkClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-7 py-3 text-base font-semibold text-[#0B1F3A] shadow-lg shadow-black/25 transition hover:bg-teal-50 active:scale-[.985]";

export const onDarkSecondaryLinkClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/[0.05] px-7 py-3 text-base font-semibold text-white transition hover:bg-white/10 active:scale-[.985]";

export const inputClass =
  "block min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-100 disabled:bg-slate-50 disabled:text-slate-400";

// Safed card (halka saya).
export const cardClass = "kq-shadow rounded-3xl border border-slate-200/80 bg-white";
