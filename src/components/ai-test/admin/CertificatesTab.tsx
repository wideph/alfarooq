"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, Ban, ExternalLink, Eye, RefreshCw, RotateCcw, Search, Undo2 } from "lucide-react";
import { CertificateDownloads, CertificatePreview } from "@/components/ai-test/certificate/CertificateCard";
import {
  ADMIN_LOCALES,
  Badge,
  Btn,
  Chips,
  ConfirmBox,
  Empty,
  LOCALE_LABELS,
  Modal,
  Spinner,
  api,
  errorText,
  fmtDate,
  input,
  type AdminLocale,
  type Notify,
} from "@/components/ai-test/admin/shared";
import type { CertificateView } from "@/lib/ai-test/certificates";

type Status = "all" | "valid" | "revoked";

type CertificateRow = {
  id: string;
  attemptId: string | null;
  studentId: string | null;
  studentEmail: string;
  diplomaTypeName: string;
  technologyName: string;
  revokedAt: string | null;
  revokeReason: string;
  view: CertificateView;
};

type MissingRow = {
  id: string;
  technologyName: string;
  level: number | null;
  decidedAt: string | null;
  student: { name: string; fatherName: string; email: string };
};

type ListResponse = { total: number; valid: number; missing: MissingRow[]; certificates: CertificateRow[] };

// Admin → Certificates: har Pass test ka Kabiliq certificate (number kabhi nahi
// badalta). Radd (revoke) karne par verify page par "Revoked" nazar aata hai.
export default function CertificatesTab({ canWrite, notify }: { canWrite: boolean; notify: Notify }) {
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("all");
  const [data, setData] = useState<ListResponse | null>(null);
  const [busyId, setBusyId] = useState("");
  const [viewing, setViewing] = useState<CertificateRow | null>(null);
  const [viewLocale, setViewLocale] = useState<AdminLocale>("en");
  const [revoking, setRevoking] = useState<CertificateRow | null>(null);
  const [reason, setReason] = useState("");
  const [restoring, setRestoring] = useState<CertificateRow | null>(null);

  const load = useCallback(async () => {
    setData(null);
    try {
      const params = new URLSearchParams({ q: query, status: status === "all" ? "" : status });
      setData(await api<ListResponse>(`/api/admin/ai-test/certificates?${params}`));
    } catch (err) {
      notify(errorText(err), "error");
      setData({ total: 0, valid: 0, missing: [], certificates: [] });
    }
  }, [query, status, notify]);

  useEffect(() => {
    load();
  }, [load]);

  async function act(id: string, body: Record<string, unknown>, message: string) {
    setBusyId(id);
    try {
      await api(`/api/admin/ai-test/certificates/${id}`, { method: "PATCH", body });
      notify(message);
      await load();
      return true;
    } catch (err) {
      notify(errorText(err), "error");
      return false;
    } finally {
      setBusyId("");
    }
  }

  async function issue(attemptId: string) {
    setBusyId(attemptId);
    try {
      const result = await api<{ code: string }>("/api/admin/ai-test/certificates", { method: "POST", body: { attemptId } });
      notify(`Certificate ${result.code} jari ho gaya`);
      await load();
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">
        Admin jab Review mein <b>Pass</b> karta hai to Kabiliq certificate khud jari hota hai (number misal: <code>KQ-7F3K-9M2P-4XQA</code>).
        Student apne dashboard se Urdu / English / Arabic PDF download karta hai; har PDF par QR code aur verify link hai. Koi bhi
        <code> /verify</code> page par number daal kar check kar sakta hai. Natija Fail karne par certificate khud <b>Revoked</b> ho jata
        hai (dobara Pass par wapas valid). Certificate kabhi delete nahi hota.
      </div>

      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setQuery(q.trim());
        }}
      >
        <input
          className={`${input} max-w-sm`}
          placeholder="Certificate number / naam / email / technology"
          value={q}
          onChange={(event) => setQ(event.target.value)}
        />
        <Btn type="submit">
          <Search className="h-4 w-4" /> Talash
        </Btn>
        <Btn kind="ghost" onClick={load} title="Refresh">
          <RefreshCw className="h-4 w-4" />
        </Btn>
      </form>
      <Chips
        value={status}
        onChange={setStatus}
        options={[
          { value: "all", label: "Sab", count: data?.total },
          { value: "valid", label: "Valid", count: data?.valid },
          { value: "revoked", label: "Revoked", count: data ? data.total - data.valid : undefined },
        ]}
      />

      {data && data.missing.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-bold text-red-800">Pass tests jin ka certificate abhi jari nahi hua ({data.missing.length})</p>
          {data.missing.map((row) => (
            <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-sm">
              <span>
                <b>{row.student.name}</b> s/o {row.student.fatherName} · {row.technologyName}
                {row.level ? ` · Level ${row.level}` : ""} · Pass: {fmtDate(row.decidedAt, false)}
              </span>
              {canWrite && (
                <Btn kind="primary" loading={busyId === row.id} onClick={() => issue(row.id)}>
                  <Award className="h-4 w-4" /> Certificate jari karein
                </Btn>
              )}
            </div>
          ))}
        </div>
      )}

      {!data && <Spinner />}
      {data && data.certificates.length === 0 && <Empty>Abhi koi certificate nahi.</Empty>}
      <div className="space-y-3">
        {data?.certificates.map((row) => {
          const busy = busyId === row.id;
          const revoked = row.view.status === "revoked";
          return (
            <div key={row.id} className={`rounded-2xl border p-4 ${revoked ? "border-red-200 bg-red-50/40" : "border-slate-200"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold tracking-wide text-slate-900" dir="ltr">
                      {row.view.code}
                    </span>
                    {revoked ? <Badge tone="red">Revoked</Badge> : <Badge tone="green">Valid</Badge>}
                  </div>
                  <div className="font-semibold text-slate-900">
                    {row.view.holderName} <span className="text-sm font-normal text-slate-500">s/o {row.view.fatherName}</span>
                  </div>
                  {(row.view.holderNameNative || row.view.fatherNameNative) && (
                    <div className="urdu-text w-fit text-sm text-slate-600" dir="rtl">
                      {row.view.holderNameNative || "—"} · {row.view.fatherNameNative || "—"}
                    </div>
                  )}
                  <div className="text-xs text-slate-600">
                    {row.diplomaTypeName} — <b>{row.technologyName}</b>
                    {row.view.level ? ` · Level ${row.view.level}` : ""}
                  </div>
                  <div className="text-xs text-slate-500">
                    Jari: {fmtDate(row.view.issuedAt, false)}
                    {row.studentEmail ? ` · ${row.studentEmail}` : " · student record delete ho chuka"}
                  </div>
                  {revoked && (
                    <div className="text-xs text-red-700">
                      Revoked {fmtDate(row.revokedAt)} — {row.revokeReason || "—"}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  <Btn
                    kind="ghost"
                    title="Dekhein / PDF"
                    onClick={() => {
                      setViewing(row);
                      setViewLocale("en");
                    }}
                  >
                    <Eye className="h-4 w-4" /> Dekhein / PDF
                  </Btn>
                  <a
                    href={row.view.verifyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    <ExternalLink className="h-4 w-4" /> Verify page
                  </a>
                  {canWrite && (
                    <>
                      <Btn
                        kind="ghost"
                        title="Student ka maujooda naam / diploma / technology certificate par (number wahi)"
                        loading={busy}
                        disabled={!row.studentId}
                        onClick={() => act(row.id, { action: "refresh" }, "Certificate ki details taaza ho gayin")}
                      >
                        <RotateCcw className="h-4 w-4" /> Details refresh
                      </Btn>
                      {revoked ? (
                        <Btn kind="ghost" disabled={busy} onClick={() => setRestoring(row)}>
                          <Undo2 className="h-4 w-4" /> Wapas valid
                        </Btn>
                      ) : (
                        <Btn
                          kind="ghost"
                          disabled={busy}
                          onClick={() => {
                            setRevoking(row);
                            setReason("");
                          }}
                        >
                          <Ban className="h-4 w-4 text-red-600" /> Revoke
                        </Btn>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {viewing && (
        <Modal title={`Certificate — ${viewing.view.code}`} onClose={() => setViewing(null)} wide>
          <div className="mb-3 flex flex-wrap gap-2">
            {ADMIN_LOCALES.map((locale) => (
              <button
                key={locale}
                type="button"
                onClick={() => setViewLocale(locale)}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
                  viewLocale === locale ? "bg-primary-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {LOCALE_LABELS[locale]}
              </button>
            ))}
          </div>
          <CertificatePreview view={viewing.view} locale={viewLocale} />
          <div className="mt-4">
            <CertificateDownloads view={viewing.view} locale="en" />
          </div>
        </Modal>
      )}

      {revoking && (
        <Modal title={`Revoke — ${revoking.view.code}`} onClose={() => setRevoking(null)}>
          <p className="mb-3 text-sm text-slate-600">
            Revoke ke baad verify page par ye certificate <b>Revoked</b> dikhega (wajah public nahi hoti). Baad mein &quot;Wapas valid&quot;
            ho sakta hai.
          </p>
          <textarea
            className={`${input} min-h-20`}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Wajah (sirf admin ke record ke liye) — misal: ghalat maloomat, dhoka"
          />
          <div className="mt-4 flex justify-end gap-2">
            <Btn onClick={() => setRevoking(null)}>Wapas</Btn>
            <Btn
              kind="danger"
              loading={busyId === revoking.id}
              disabled={!reason.trim()}
              onClick={() =>
                act(revoking.id, { action: "revoke", reason }, "Certificate revoke ho gaya").then((ok) => ok && setRevoking(null))
              }
            >
              Revoke
            </Btn>
          </div>
        </Modal>
      )}

      {restoring && (
        <ConfirmBox
          text={
            <>
              Certificate <b>{restoring.view.code}</b> ({restoring.view.holderName}) wapas <b>valid</b> karein?
            </>
          }
          confirmLabel="Valid karein"
          busy={busyId === restoring.id}
          onConfirm={() => act(restoring.id, { action: "restore" }, "Certificate wapas valid").then(() => setRestoring(null))}
          onCancel={() => setRestoring(null)}
        />
      )}
    </div>
  );
}
