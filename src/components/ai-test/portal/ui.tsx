"use client";

import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, ShieldAlert } from "lucide-react";
import { useT } from "@/components/ai-test/portal/PortalProvider";
import { inputClass, primaryLinkClass, secondaryLinkClass } from "@/components/ai-test/portal/styles";

// Client components purane import ke saath chalte rahein.
export { inputClass, primaryLinkClass, secondaryLinkClass };

// Kabiliq portal ka UI kit. RTL / LTR dono: sirf logical classes
// (ms / me / ps / pe / start / end / text-start).

export function PageShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return <div className={`mx-auto w-full ${wide ? "max-w-5xl" : "max-w-3xl"} px-4 py-8 sm:px-6 sm:py-12`}>{children}</div>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`kq-shadow rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-8 ${className}`}>{children}</section>;
}

export function Title({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="kq-display text-2xl text-[#0B1F3A] sm:text-[1.75rem]">{children}</h1>
      {sub && <p className="mt-2 text-sm leading-7 text-slate-600 sm:text-base">{sub}</p>}
    </div>
  );
}

export function SectionLabel({ index, children }: { index?: number; children: ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      {index !== undefined && (
        <span className="kq-num grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#0B1F3A] text-xs font-bold text-teal-200">{index}</span>
      )}
      <h2 className="text-base font-bold text-slate-900">{children}</h2>
      <span className="h-px flex-1 bg-slate-200" />
    </div>
  );
}

export function PrimaryButton({
  children,
  loading,
  disabled,
  type = "button",
  onClick,
  className = "",
}: {
  children: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button type={type} onClick={onClick} disabled={disabled || loading} className={`${primaryLinkClass} ${className}`}>
      {loading && <Loader2 className="h-5 w-5 animate-spin" />}
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  onClick,
  disabled,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`${secondaryLinkClass} disabled:opacity-60 ${className}`}>
      {children}
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-800">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-6 text-slate-500">{hint}</span>}
    </label>
  );
}

export function Alert({
  kind = "error",
  children,
}: {
  kind?: "error" | "warning" | "success" | "info";
  children: ReactNode;
}) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-800",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    info: "border-sky-200 bg-sky-50 text-sky-900",
  }[kind];
  const Icon = { error: AlertTriangle, warning: AlertTriangle, success: CheckCircle2, info: Info }[kind];
  return (
    <div role={kind === "error" ? "alert" : undefined} className={`flex gap-3 rounded-2xl border px-4 py-3 text-sm leading-7 ${styles}`}>
      <Icon className="mt-1 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function FraudWarning({ text }: { text: string }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-red-200 bg-gradient-to-b from-red-50 to-white p-4 text-red-900">
      <ShieldAlert className="mt-1 h-6 w-6 shrink-0 text-red-600" />
      <p dir="auto" className="kq-prose text-[0.95rem]">
        {text}
      </p>
    </div>
  );
}

export type BankInfo = {
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban: string;
  bankNote: string;
};

export function BankDetails({ bank }: { bank: BankInfo }) {
  const t = useT();
  const rows: Array<[string, string]> = [
    [t.dashboard.bank, bank.bankName],
    [t.dashboard.accountTitle, bank.accountTitle],
    [t.dashboard.accountNumber, bank.accountNumber],
    [t.dashboard.iban, bank.iban],
  ];
  const filled = rows.filter(([, value]) => value);
  if (filled.length === 0 && !bank.bankNote) {
    return <Alert kind="warning">{t.dashboard.bankMissing}</Alert>;
  }
  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-white">
      <dl className="divide-y divide-emerald-100">
        {filled.map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3">
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd dir="ltr" className="select-all break-all font-mono text-base font-bold tracking-wide text-slate-900">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {bank.bankNote && (
        <p dir="auto" className="whitespace-pre-line border-t border-emerald-100 bg-emerald-50 px-4 py-3 text-sm leading-7 text-emerald-900">
          {bank.bankNote}
        </p>
      )}
    </div>
  );
}

export function Spinner() {
  return (
    <div className="flex justify-center py-24">
      <Loader2 className="h-8 w-8 animate-spin text-teal-700" />
    </div>
  );
}

// Login / register: bari screen par ek taraf brand ka gehra panel, doosri taraf form.
export function AuthShell({ aside, children }: { aside: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-[76rem] gap-8 px-4 py-8 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,.72fr)_minmax(0,1.28fr)] lg:items-start lg:gap-12 lg:py-14">
      <aside className="relative isolate hidden overflow-hidden rounded-[2rem] bg-[#0B1F3A] p-9 text-white lg:sticky lg:top-24 lg:block xl:p-10">
        <div
          className="absolute inset-0 -z-10"
          style={{
            backgroundImage:
              "radial-gradient(30rem 22rem at 100% 0%, rgba(20,184,166,.32), transparent 62%), radial-gradient(26rem 20rem at 0% 100%, rgba(224,168,46,.18), transparent 60%)",
          }}
          aria-hidden
        />
        <div className="kq-pattern absolute inset-0 -z-10 opacity-[0.06]" aria-hidden />
        {aside}
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export async function postJson<T = Record<string, unknown>>(url: string, body?: unknown, fallback = "Error"): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || fallback);
  return data;
}
