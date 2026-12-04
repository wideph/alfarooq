"use client";

import { useEffect, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import { formatMoney, officeFetch, todayInputDate } from "@/lib/office/client";
import { STATUS_LABELS } from "@/lib/office/labels";
import type { ToastKind } from "@/components/Toast";
import { inputCls, primaryBtnCls } from "./ui";

// §W67 (BR35) — super admin ka manual courier kharcha: system se bahar wale
// case ka courier (kisi case / office par nahi — sirf admin profit se minus),
// ya kisi case ka dobara courier (case chunein → us case ka kharcha, booking
// office ka pehle wala formula). Courier → user ka "Courier kharcha", Bykea →
// "Other expenses" (dono "Admin se wasooli baqi" mein).

type CourierUser = { adminId: string; name: string; role: string };
type CaseOption = {
  id: string;
  caseNumber: string;
  clientName: string | null;
  rollNumber: string | null;
  registrationNumber: string | null;
  status: string;
  officeName: string | null;
};

function caseLine(row: CaseOption) {
  const ids = [row.rollNumber ? `Roll ${row.rollNumber}` : "", row.registrationNumber ? `Reg ${row.registrationNumber}` : ""]
    .filter(Boolean)
    .join(" · ");
  return [row.clientName, ids, row.officeName].filter(Boolean).join(" · ");
}

export default function ManualCourierExpenseModal({
  onClose,
  onToast,
}: {
  onClose: () => void;
  onToast: (message: string, kind: ToastKind) => void;
}) {
  const [users, setUsers] = useState<CourierUser[] | null>(null);
  const [form, setForm] = useState({ adminId: "", courierAmount: "", bykeaAmount: "", expenseDate: todayInputDate(), reason: "" });
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CaseOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<CaseOption | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    officeFetch<{ users: CourierUser[] }>("/api/office/dept-expenses/manual").then((res) => {
      const list = res.ok ? res.data.users : [];
      setUsers(list);
      if (list.length === 1) setForm((current) => ({ ...current, adminId: list[0].adminId }));
    });
  }, []);

  // Case search (debounced) — tamam offices, delivered bhi (dobara courier).
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2 || picked) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      const res = await officeFetch<{ cases: CaseOption[] }>(`/api/office/dept-expenses/manual?q=${encodeURIComponent(q)}`);
      if (cancelled) return;
      setSearching(false);
      setResults(res.ok ? res.data.cases : []);
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, picked]);

  const courier = Number(form.courierAmount.replace(/,/g, "")) || 0;
  const bykea = Number(form.bykeaAmount.replace(/,/g, "")) || 0;
  const user = users?.find((row) => row.adminId === form.adminId) ?? null;

  async function submit() {
    if (!form.adminId) return onToast("Courier user chunein", "error");
    if (courier <= 0 && bykea <= 0) return onToast("Courier ya Bykea ki raqam likhein", "error");
    if (!form.reason.trim()) return onToast("Wajah lazmi hai", "error");
    setSaving(true);
    const res = await officeFetch<{ caseNumber: string | null }>("/api/office/dept-expenses/manual", {
      method: "POST",
      json: {
        adminId: form.adminId,
        courierAmount: form.courierAmount.trim() || undefined,
        bykeaAmount: form.bykeaAmount.trim() || undefined,
        expenseDate: form.expenseDate || undefined,
        reason: form.reason.trim(),
        caseId: picked?.id,
      },
    });
    setSaving(false);
    if (!res.ok) return onToast(res.error, "error");
    // office:changed → Department kharche / profit sections khud taaza.
    onToast(
      `Manual kharcha add ho gaya${res.data.caseNumber ? ` — case ${res.data.caseNumber}` : " — kisi case se nahi"}`,
      "success"
    );
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/40 p-4" onClick={() => !saving && onClose()}>
      <div
        className="max-h-[92vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Manual courier kharcha</h3>
            <p className="text-xs text-slate-500">Jo case system mein nahi, ya kisi case ka dobara courier</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Band karein"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-slate-500">Courier user (jis ne kharcha kiya) *</label>
            <select
              className={`${inputCls} w-full`}
              value={form.adminId}
              disabled={users === null}
              onChange={(e) => setForm({ ...form, adminId: e.target.value })}
            >
              <option value="">{users === null ? "Load ho raha hai…" : users.length ? "Chunein…" : "Courier ka koi user nahi"}</option>
              {(users ?? []).map((row) => (
                <option key={row.adminId} value={row.adminId}>
                  {row.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Courier (Rs)</label>
            <input
              className={`${inputCls} w-full`}
              inputMode="decimal"
              placeholder="Maslan: 350"
              value={form.courierAmount}
              onChange={(e) => setForm({ ...form, courierAmount: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Bykea (Rs)</label>
            <input
              className={`${inputCls} w-full`}
              inputMode="decimal"
              placeholder="Maslan: 200"
              value={form.bykeaAmount}
              onChange={(e) => setForm({ ...form, bykeaAmount: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Date</label>
            <input
              type="date"
              className={`${inputCls} w-full`}
              value={form.expenseDate}
              onChange={(e) => setForm({ ...form, expenseDate: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-slate-500">Wajah *</label>
            <textarea
              className={`${inputCls} min-h-[72px] w-full`}
              placeholder="Maslan: Ahmed (system se bahar) ka courier Lahore"
              maxLength={250}
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-slate-500">Case (optional — sirf jab kisi case par lagana ho)</label>
            {picked ? (
              <div className="flex items-start justify-between gap-2 rounded-xl border border-primary-200 bg-primary-50 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-primary-800">{picked.caseNumber}</p>
                  <p className="truncate text-xs text-slate-600">{caseLine(picked)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPicked(null);
                    setQuery("");
                  }}
                  className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600"
                >
                  Hatayein
                </button>
              </div>
            ) : (
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  className={`${inputCls} w-full pl-9`}
                  placeholder="Case #, naam, Roll / Reg number…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {searching && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />}
                {results.length > 0 && (
                  <ul className="mt-1 max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                    {results.map((row) => (
                      <li key={row.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setPicked(row);
                            setResults([]);
                          }}
                          className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
                        >
                          <span className="font-semibold text-slate-800">{row.caseNumber}</span>
                          <span className="ml-2 text-[11px] text-slate-400">{STATUS_LABELS[row.status] || row.status}</span>
                          <span className="block truncate text-xs text-slate-500">{caseLine(row)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {!searching && query.trim().length >= 2 && results.length === 0 && (
                  <p className="mt-1 text-xs text-slate-400">Koi case nahi mila</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-1 rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-900">
          {courier > 0 && (
            <p>
              Courier {formatMoney(courier)} → {user?.name || "courier user"} ka &quot;Courier kharcha&quot; (admin se wasooli baqi)
            </p>
          )}
          {bykea > 0 && (
            <p>
              Bykea {formatMoney(bykea)} → {user?.name || "courier user"} ka &quot;Other expenses&quot; (admin se wasooli baqi)
            </p>
          )}
          <p className="font-semibold">
            {picked
              ? `Case ${picked.caseNumber} ka kharcha banega — booking office ke share se pehle wale formula ke mutabiq minus.`
              : "Kisi case / office par nahi — sirf admin profit se minus."}
          </p>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 disabled:opacity-50"
          >
            Cancel
          </button>
          <button type="button" disabled={saving} onClick={() => void submit()} className={primaryBtnCls}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Kharcha add karein
          </button>
        </div>
      </div>
    </div>
  );
}
