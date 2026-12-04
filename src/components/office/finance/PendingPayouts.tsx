"use client";

import { useState } from "react";
import { Clock, Loader2, ShieldCheck } from "lucide-react";
import { formatDate, formatMoney, officeFetch } from "@/lib/office/client";
import { PAYMENT_METHOD_LABELS } from "@/lib/office/labels";
import type { ToastKind } from "@/components/Toast";
import { SectionHeader } from "./ui";
import type { PayoutRequestRow } from "./types";

// Pending payout requests — accept / reject member ke apne view (Mera account)
// se hota hai. §W67: super admin member ki jagah "Force accept" kar sakta hai
// (ledger remarks + audit + member ke view mein "Force accept (admin)").
export default function PendingPayouts({
  requests,
  canForce = false,
  onChanged,
  onToast,
}: {
  requests: PayoutRequestRow[];
  canForce?: boolean;
  onChanged?: () => Promise<void> | void;
  onToast?: (message: string, kind: ToastKind) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);

  async function forceAccept(row: PayoutRequestRow) {
    if (
      !confirm(
        `${row.member?.name || "Member"} ne abhi ye payout (${formatMoney(row.amount)}) accept nahi kiya. Aap admin ki taraf se FORCE accept karein? Ye log mein "Force accept (admin)" likha jayega.`
      )
    )
      return;
    setBusy(row.id);
    const res = await officeFetch(`/api/office/payouts/${row.id}`, { method: "POST", json: { action: "accept" } });
    setBusy(null);
    if (!res.ok) {
      onToast?.(res.error, "error");
      return;
    }
    onToast?.(`${formatMoney(row.amount)} force accept ho gaya — ${row.member?.name || "member"} ke hisaab mein`, "success");
    await onChanged?.();
  }

  if (requests.length === 0) return null;
  return (
    <section className="space-y-2">
      <SectionHeader
        icon={<Clock className="h-4 w-4 text-amber-500" />}
        title="Pending payout requests"
        count={requests.length}
      />
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {requests.map((r) => (
          <li
            key={r.id}
            className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 px-3 py-2.5 text-sm shadow-sm"
          >
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-800">
                {r.member?.name || "—"}
                <span className="ml-1 text-xs font-normal text-slate-500">· {r.bookingOffice?.name || "—"}</span>
              </p>
              <p className="text-xs text-slate-400">
                {formatDate(r.entryDate)}
                {r.method ? ` · ${PAYMENT_METHOD_LABELS[r.method] || r.method}` : ""}
                {r.remarks ? ` · ${r.remarks}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className="font-bold text-slate-900">{formatMoney(r.amount)}</span>
              {canForce ? (
                <button
                  type="button"
                  disabled={busy === r.id}
                  onClick={() => void forceAccept(r)}
                  title="Member ki jagah admin accept kare — log mein Force accept likha jata hai"
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-orange-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-orange-700 disabled:opacity-50"
                >
                  {busy === r.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShieldCheck className="h-3 w-3" />}
                  Force accept
                </button>
              ) : (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700">Pending</span>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="text-xs text-slate-400">
        Accept / reject member ke apne account se hota hai
        {canForce ? " — ya admin \"Force accept\" kar sakta hai (log mein likha jata hai)." : "."}
      </p>
    </section>
  );
}
