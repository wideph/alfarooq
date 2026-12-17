"use client";

import type { ReactNode } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 ${className}`}>
      {children}
    </section>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return <h1 className="ait-nastaliq mb-4 text-2xl font-normal text-slate-900 sm:text-3xl">{children}</h1>;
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
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary-600 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {loading && <Loader2 className="h-5 w-5 animate-spin" />}
      {children}
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-800">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-100";

export function Alert({
  kind = "error",
  children,
}: {
  kind?: "error" | "warning" | "success" | "info";
  children: ReactNode;
}) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-800",
    warning: "border-amber-300 bg-amber-50 text-amber-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    info: "border-sky-200 bg-sky-50 text-sky-900",
  }[kind];
  return <div className={`rounded-2xl border px-4 py-3 text-sm leading-7 ${styles}`}>{children}</div>;
}

export function FraudWarning({ text }: { text: string }) {
  return (
    <div className="flex gap-3 rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-red-900">
      <AlertTriangle className="mt-1 h-6 w-6 shrink-0 text-red-600" />
      <p className="ait-nastaliq text-base">{text}</p>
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
  const rows: Array<[string, string]> = [
    ["بینک", bank.bankName],
    ["اکاؤنٹ ٹائٹل", bank.accountTitle],
    ["اکاؤنٹ نمبر", bank.accountNumber],
    ["IBAN", bank.iban],
  ];
  const filled = rows.filter(([, value]) => value);
  if (filled.length === 0 && !bank.bankNote) {
    return <Alert kind="warning">اکاؤنٹ کی تفصیل ابھی درج نہیں کی گئی — ادارے سے رابطہ کریں۔</Alert>;
  }
  return (
    <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4">
      <dl className="space-y-2">
        {filled.map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-baseline justify-between gap-2">
            <dt className="text-sm text-emerald-900">{label}</dt>
            <dd dir="ltr" className="select-all font-mono text-base font-bold text-slate-900">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {bank.bankNote && <p className="mt-3 whitespace-pre-line text-sm leading-7 text-emerald-900">{bank.bankNote}</p>}
    </div>
  );
}

export async function postJson<T = Record<string, unknown>>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || "کچھ مسئلہ ہو گیا، دوبارہ کوشش کریں۔");
  return data;
}
