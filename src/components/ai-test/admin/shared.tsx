"use client";

import { useState, type ReactNode } from "react";
import { Languages, Loader2 } from "lucide-react";

export type Notify = (message: string, kind?: "success" | "error" | "info") => void;

export async function api<T = Record<string, unknown>>(
  url: string,
  options: { method?: string; body?: unknown } = {}
): Promise<T> {
  const response = await fetch(url, {
    method: options.method || "GET",
    headers: options.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || `Request fail (${response.status})`);
  return data;
}

export function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Kuch masla ho gaya";
}

export function fmtDate(value: string | Date | null | undefined, withTime = true) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    timeZone: "Asia/Karachi",
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function fmtBytes(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const input =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100";

export function Btn({
  children,
  onClick,
  kind = "default",
  disabled,
  loading,
  type = "button",
  title,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: "default" | "primary" | "danger" | "success" | "ghost";
  disabled?: boolean;
  loading?: boolean;
  type?: "button" | "submit";
  title?: string;
  className?: string;
}) {
  const styles = {
    default: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
    primary: "bg-primary-600 text-white hover:bg-primary-700",
    danger: "bg-red-600 text-white hover:bg-red-700",
    success: "bg-emerald-600 text-white hover:bg-emerald-700",
    ghost: "text-slate-600 hover:bg-slate-100",
  }[kind];
  return (
    <button
      type={type}
      title={title}
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "green" | "red" | "amber" | "blue" }) {
  const styles = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-emerald-100 text-emerald-800",
    red: "bg-red-100 text-red-700",
    amber: "bg-amber-100 text-amber-800",
    blue: "bg-sky-100 text-sky-800",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold ${styles}`}>{children}</span>;
}

export function Chips<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: Array<{ value: T; label: string; count?: number }>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
            value === option.value ? "bg-primary-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          {option.label}
          {option.count ? ` (${option.count})` : ""}
        </button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">{children}</div>;
}

export function Spinner() {
  return (
    <div className="flex justify-center py-10">
      <Loader2 className="h-6 w-6 animate-spin text-primary-500" />
    </div>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-[120] flex items-start justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-6" onClick={onClose}>
      <div
        className={`my-4 w-full ${wide ? "max-w-5xl" : "max-w-lg"} rounded-2xl bg-white shadow-2xl`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <h3 className="font-bold text-slate-900">{title}</h3>
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100">
            ✕
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

// window.confirm ki jagah — chhota tasdeeq modal.
export function ConfirmBox({
  text,
  confirmLabel = "Haan",
  danger,
  onConfirm,
  onCancel,
  busy,
}: {
  text: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}) {
  return (
    <Modal title="Tasdeeq" onClose={onCancel}>
      <div className="mb-5 text-sm leading-6 text-slate-700">{text}</div>
      <div className="flex justify-end gap-2">
        <Btn onClick={onCancel}>Nahi</Btn>
        <Btn kind={danger ? "danger" : "primary"} onClick={onConfirm} loading={busy}>
          {confirmLabel}
        </Btn>
      </div>
    </Modal>
  );
}

// ---- Kabiliq: teen zabanon ke tarjume (admin forms) ----

export const ADMIN_LOCALES = ["ur", "en", "ar"] as const;
export type AdminLocale = (typeof ADMIN_LOCALES)[number];
export type LangMap = Partial<Record<AdminLocale, Record<string, string>>>;

export const LOCALE_LABELS: Record<AdminLocale, string> = { ur: "اردو (Urdu)", en: "English", ar: "العربية (Arabic)" };

// API se aaya i18n → form state (sirf string fields).
export function toLangMap(value: unknown): LangMap {
  const result: LangMap = {};
  if (!value || typeof value !== "object") return result;
  for (const locale of ADMIN_LOCALES) {
    const entry = (value as Record<string, unknown>)[locale];
    if (!entry || typeof entry !== "object") continue;
    const clean: Record<string, string> = {};
    for (const [key, raw] of Object.entries(entry as Record<string, unknown>)) if (typeof raw === "string") clean[key] = raw;
    result[locale] = clean;
  }
  return result;
}

export function setLangField(map: LangMap, locale: AdminLocale, field: string, text: string): LangMap {
  return { ...map, [locale]: { ...(map[locale] || {}), [field]: text } };
}

// Asal (aam tor par Urdu) text ke neeche English / Arabic (ya teeno) ke khane +
// "AI se tarjuma" — AI sirf mashwara deta hai, save admin karta hai.
export function TranslationEditor({
  fields,
  source,
  value,
  onChange,
  locales = ["en", "ar"],
  disabled,
  notify,
  hint,
}: {
  fields: Array<{ key: string; label: string; multiline?: boolean; placeholder?: string | Partial<Record<AdminLocale, string>> }>;
  source: Record<string, string>;
  value: LangMap;
  onChange: (next: LangMap) => void;
  locales?: AdminLocale[];
  disabled?: boolean;
  notify: Notify;
  hint?: string;
}) {
  const [busy, setBusy] = useState(false);
  const hasSource = fields.some((field) => (source[field.key] || "").trim());

  async function translate() {
    setBusy(true);
    try {
      const texts: Record<string, string> = {};
      for (const field of fields) if ((source[field.key] || "").trim()) texts[field.key] = source[field.key];
      const data = await api<{ translations: LangMap }>("/api/admin/ai-test/translate", {
        method: "POST",
        body: { texts, targets: locales },
      });
      let next = value;
      for (const locale of locales) {
        for (const [key, text] of Object.entries(data.translations[locale] || {})) next = setLangField(next, locale, key, text);
      }
      onChange(next);
      notify("Tarjuma aa gaya — dekh kar Save karein", "info");
    } catch (error) {
      notify(errorText(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-sky-100 bg-sky-50/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-slate-800">Doosri zabanein</p>
          <p className="text-xs text-slate-500">
            {hint || "Student jo zaban chune, wahi text dekhe. Khali chhorein to asal text (ya built-in tarjuma) dikhega."}
          </p>
        </div>
        <Btn kind="ghost" onClick={translate} loading={busy} disabled={disabled || !hasSource} className="ring-1 ring-sky-200">
          <Languages className="h-4 w-4" /> AI se tarjuma
        </Btn>
      </div>
      {locales.map((locale) => (
        <div key={locale} className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wide text-sky-800">{LOCALE_LABELS[locale]}</p>
          {fields.map((field) => {
            const common = {
              value: value[locale]?.[field.key] || "",
              disabled,
              dir: locale === "en" ? ("ltr" as const) : ("rtl" as const),
              placeholder: (typeof field.placeholder === "string" ? field.placeholder : field.placeholder?.[locale]) || field.label,
              className: `${input} ${locale === "en" ? "" : "text-right"}`,
            };
            return (
              <label key={field.key} className="block">
                {fields.length > 1 && <span className="mb-1 block text-xs text-slate-500">{field.label}</span>}
                {field.multiline ? (
                  <textarea
                    {...common}
                    rows={3}
                    onChange={(event) => onChange(setLangField(value, locale, field.key, event.target.value))}
                  />
                ) : (
                  <input {...common} onChange={(event) => onChange(setLangField(value, locale, field.key, event.target.value))} />
                )}
              </label>
            );
          })}
        </div>
      ))}
    </div>
  );
}
