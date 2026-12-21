"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ExternalLink, RefreshCw, X } from "lucide-react";
import { Badge, Btn, Chips, Empty, Modal, Spinner, api, errorText, fmtDate, input, type Notify } from "@/components/ai-test/admin/shared";
import { refreshAdminCounts, useCountChange } from "@/lib/admin-counts-client";

type Status = "pending" | "approved" | "rejected";

type PaymentRow = {
  id: string;
  feeAmount: number;
  discountAmount: number;
  amountDue: number;
  discountCode: string;
  slipName: string | null;
  slipMime: string | null;
  hasSlip: boolean;
  status: string;
  adminNote: string;
  attemptsAllowed: number;
  attemptsUsed: number;
  reviewedAt: string | null;
  reviewedBy: string | null;
  createdAt: string;
  student: { id: string; name: string; fatherName: string; email: string; diplomaTypeName: string; technologyName: string };
};

function money(value: number) {
  return `Rs ${value.toLocaleString("en-US")}`;
}

export default function PaymentsTab({
  canWrite,
  notify,
  pendingCount: livePending,
  focusId = "",
}: {
  canWrite: boolean;
  notify: Notify;
  // Nav wali ginti (har 20 second) — badle to list chupke se taaza (nayi slip foran nazar aaye).
  pendingCount?: number;
  // Notification se aayi payment — upar nazar aaye.
  focusId?: string;
}) {
  const [status, setStatus] = useState<Status>("pending");
  const [rows, setRows] = useState<PaymentRow[] | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [busyId, setBusyId] = useState("");
  const [rejecting, setRejecting] = useState<PaymentRow | null>(null);
  const [note, setNote] = useState("");
  // Kaun si payment nazar mein laayi ja chuki (bell se nayi aaye to dobara).
  const focusedRef = useRef("");

  const load = useCallback(
    async (quiet = false) => {
      if (!quiet) setRows(null);
      try {
        const data = await api<{ payments: PaymentRow[]; pendingCount: number }>(`/api/admin/ai-test/payments?status=${status}`);
        setRows(data.payments);
        setPendingCount(data.pendingCount);
      } catch (err) {
        if (!quiet) {
          notify(errorText(err), "error");
          setRows([]);
        }
      }
    },
    [status, notify]
  );

  useEffect(() => {
    load();
  }, [load]);

  const quietReload = useCallback(() => {
    void load(true);
  }, [load]);
  useCountChange(livePending, quietReload);

  useEffect(() => {
    if (!focusId || focusedRef.current === focusId || !rows?.some((row) => row.id === focusId)) return;
    focusedRef.current = focusId;
    document.getElementById(`kq-payment-${focusId}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [rows, focusId]);

  async function act(payment: PaymentRow, action: "approve" | "reject", rejectNote = "") {
    setBusyId(payment.id);
    try {
      await api(`/api/admin/ai-test/payments/${payment.id}`, { method: "PATCH", body: { action, note: rejectNote } });
      notify(action === "approve" ? `${payment.student.name} — test allow ho gaya` : "Payment reject ho gayi");
      setRejecting(null);
      setNote("");
      load();
      // Nav / tab ka number foran kam.
      void refreshAdminCounts();
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Chips<Status>
          value={status}
          onChange={setStatus}
          options={[
            { value: "pending", label: "Pending", count: pendingCount },
            { value: "approved", label: "Approved" },
            { value: "rejected", label: "Rejected" },
          ]}
        />
        <Btn kind="ghost" onClick={() => load()} title="Refresh">
          <RefreshCw className="h-4 w-4" />
        </Btn>
      </div>
      <p className="mb-4 text-xs text-slate-500">
        Approve = student ko foran &quot;Click to Test&quot; button nazar aane lagta hai (ek fees par {""}
        settings wale attempts — pehla + dobara).
      </p>

      {!rows && <Spinner />}
      {rows && rows.length === 0 && <Empty>Koi payment nahi.</Empty>}
      <div className="grid gap-4 md:grid-cols-2">
        {rows?.map((payment) => {
          const slipUrl = `/api/admin/ai-test/payments/${payment.id}/slip`;
          const isImage = payment.slipMime?.startsWith("image/");
          return (
            <div
              key={payment.id}
              id={`kq-payment-${payment.id}`}
              className={`rounded-2xl border p-4 ${
                payment.id === focusId ? "border-amber-400 ring-2 ring-amber-200" : "border-slate-200"
              }`}
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900">{payment.student.name}</div>
                  <div className="text-xs text-slate-500">
                    s/o {payment.student.fatherName} · {payment.student.email}
                  </div>
                  <div className="text-xs text-slate-500">
                    {payment.student.diplomaTypeName} — {payment.student.technologyName}
                  </div>
                </div>
                {payment.status === "pending" && <Badge tone="amber">Pending</Badge>}
                {payment.status === "approved" && <Badge tone="green">Approved</Badge>}
                {payment.status === "rejected" && <Badge tone="red">Rejected</Badge>}
              </div>
              <div className="mb-3 text-sm text-slate-700">
                Raqam: <b>{money(payment.amountDue)}</b>
                {payment.discountCode && (
                  <span className="text-xs text-slate-500">
                    {" "}
                    (fees {money(payment.feeAmount)} − code {payment.discountCode} {money(payment.discountAmount)})
                  </span>
                )}
                <div className="text-xs text-slate-500">
                  Jama: {fmtDate(payment.createdAt)}
                  {payment.reviewedAt && ` · Review: ${fmtDate(payment.reviewedAt)} (${payment.reviewedBy || ""})`}
                </div>
                {payment.status === "approved" && (
                  <div className="text-xs text-slate-500">
                    Attempts: {payment.attemptsUsed} / {payment.attemptsAllowed}
                  </div>
                )}
                {payment.adminNote && <div className="text-xs text-red-600">Wajah: {payment.adminNote}</div>}
              </div>
              {payment.hasSlip ? (
                isImage ? (
                  <a href={slipUrl} target="_blank" rel="noreferrer" className="block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={slipUrl} alt="Payment slip" className="max-h-64 w-full rounded-xl border border-slate-200 object-contain" />
                  </a>
                ) : (
                  <a href={slipUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700">
                    <ExternalLink className="h-4 w-4" /> Slip kholen ({payment.slipName || "PDF"})
                  </a>
                )
              ) : (
                <p className="text-xs text-slate-500">Slip nahi (poora discount / manual ijazat)</p>
              )}
              {canWrite && payment.status !== "approved" && (
                <div className="mt-3 flex gap-2">
                  <Btn kind="success" loading={busyId === payment.id} onClick={() => act(payment, "approve")}>
                    <Check className="h-4 w-4" /> Approve — test allow
                  </Btn>
                  {payment.status === "pending" && (
                    <Btn kind="danger" disabled={busyId === payment.id} onClick={() => setRejecting(payment)}>
                      <X className="h-4 w-4" /> Reject
                    </Btn>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {rejecting && (
        <Modal title={`Reject — ${rejecting.student.name}`} onClose={() => setRejecting(null)}>
          <label className="block text-sm">
            <span className="mb-1 block font-semibold text-slate-700">Wajah (student ko nazar aayegi)</span>
            <textarea className={`${input} min-h-24`} dir="auto" value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
          <div className="mt-4 flex justify-end gap-2">
            <Btn onClick={() => setRejecting(null)}>Wapas</Btn>
            <Btn kind="danger" loading={busyId === rejecting.id} onClick={() => act(rejecting, "reject", note)}>
              Reject karein
            </Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}
