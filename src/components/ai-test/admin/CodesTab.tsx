"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Badge, Btn, ConfirmBox, Empty, Modal, Spinner, api, errorText, fmtDate, input, type Notify } from "@/components/ai-test/admin/shared";

type Code = {
  id: string;
  code: string;
  kind: "percent" | "amount";
  value: number;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
  note: string;
  createdAt: string;
};

const emptyForm = { code: "", kind: "percent" as "percent" | "amount", value: "100", maxUses: "10", expiresAt: "", note: "" };

function describe(code: Pick<Code, "kind" | "value">) {
  if (code.kind === "percent") return code.value >= 100 ? "Poori fees maaf (100%)" : `${code.value}% discount`;
  return `Rs ${code.value.toLocaleString("en-US")} discount`;
}

export default function CodesTab({ canWrite, notify }: { canWrite: boolean; notify: Notify }) {
  const [codes, setCodes] = useState<Code[] | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<Code | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Code | null>(null);

  const load = useCallback(async () => {
    try {
      setCodes((await api<{ codes: Code[] }>("/api/admin/ai-test/codes")).codes);
    } catch (err) {
      notify(errorText(err), "error");
      setCodes([]);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  function openNew() {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  }

  function openEdit(code: Code) {
    setEditing(code);
    setForm({
      code: code.code,
      kind: code.kind,
      value: String(code.value),
      maxUses: String(code.maxUses),
      expiresAt: code.expiresAt ? code.expiresAt.slice(0, 10) : "",
      note: code.note,
    });
    setOpen(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const body = { ...form, isActive: editing ? editing.isActive : true };
      if (editing) await api(`/api/admin/ai-test/codes/${editing.id}`, { method: "PATCH", body });
      else await api("/api/admin/ai-test/codes", { method: "POST", body });
      notify("Code save ho gaya");
      setOpen(false);
      load();
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(code: Code) {
    try {
      await api(`/api/admin/ai-test/codes/${code.id}`, { method: "PATCH", body: { isActive: !code.isActive } });
      load();
    } catch (err) {
      notify(errorText(err), "error");
    }
  }

  async function remove(code: Code) {
    try {
      await api(`/api/admin/ai-test/codes/${code.id}`, { method: "DELETE" });
      notify("Code delete ho gaya");
      setDeleting(null);
      load();
    } catch (err) {
      notify(errorText(err), "error");
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          Poori fees maaf wala code (100%) → student ko slip ke baghair foran &quot;Click to Test&quot;. Kam discount → baqi fees ki slip.
        </p>
        {canWrite && (
          <Btn kind="primary" onClick={openNew}>
            <Plus className="h-4 w-4" /> Naya code
          </Btn>
        )}
      </div>

      {!codes && <Spinner />}
      {codes && codes.length === 0 && <Empty>Abhi koi discount code nahi.</Empty>}
      {codes && codes.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
                <th className="py-2 pr-2">Code</th>
                <th className="py-2 pr-2">Discount</th>
                <th className="py-2 pr-2">Entries</th>
                <th className="py-2 pr-2">Expiry</th>
                <th className="py-2 pr-2">Status</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {codes.map((code) => (
                <tr key={code.id} className="border-b border-slate-100">
                  <td className="py-2 pr-2">
                    <span className="font-mono font-bold">{code.code}</span>
                    {code.note && <div className="text-xs text-slate-500">{code.note}</div>}
                  </td>
                  <td className="py-2 pr-2">{describe(code)}</td>
                  <td className="py-2 pr-2">
                    {code.usedCount} / {code.maxUses}
                  </td>
                  <td className="py-2 pr-2 text-xs">{code.expiresAt ? fmtDate(code.expiresAt, false) : "—"}</td>
                  <td className="py-2 pr-2">
                    {!code.isActive ? (
                      <Badge>Band</Badge>
                    ) : code.usedCount >= code.maxUses ? (
                      <Badge tone="amber">Entries khatam</Badge>
                    ) : code.expiresAt && new Date(code.expiresAt) < new Date() ? (
                      <Badge tone="amber">Expire</Badge>
                    ) : (
                      <Badge tone="green">Chalu</Badge>
                    )}
                  </td>
                  <td className="py-2 text-right">
                    {canWrite && (
                      <div className="flex justify-end gap-1">
                        <Btn kind="ghost" onClick={() => toggle(code)}>
                          {code.isActive ? "Band" : "Chalu"}
                        </Btn>
                        <Btn kind="ghost" onClick={() => openEdit(code)} title="Edit">
                          <Pencil className="h-4 w-4" />
                        </Btn>
                        <Btn kind="ghost" onClick={() => setDeleting(code)} title="Delete">
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Btn>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {open && (
        <Modal title={editing ? `Edit — ${editing.code}` : "Naya discount code"} onClose={() => setOpen(false)}>
          <form onSubmit={save} className="space-y-3 text-sm">
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">Code</span>
              <input
                className={`${input} font-mono uppercase`}
                value={form.code}
                disabled={Boolean(editing)}
                onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })}
                placeholder="MISAL: FREE2026"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block font-semibold text-slate-700">Qisam</span>
                <select className={input} value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value as "percent" | "amount" })}>
                  <option value="percent">Percent (%)</option>
                  <option value="amount">Raqam (Rs)</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block font-semibold text-slate-700">{form.kind === "percent" ? "Percent (100 = poori maaf)" : "Raqam (Rs)"}</span>
                <input className={input} type="number" min={1} value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block font-semibold text-slate-700">Kitni entries</span>
                <input className={input} type="number" min={1} value={form.maxUses} onChange={(event) => setForm({ ...form, maxUses: event.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block font-semibold text-slate-700">Expiry (optional)</span>
                <input className={input} type="date" value={form.expiresAt} onChange={(event) => setForm({ ...form, expiresAt: event.target.value })} />
              </label>
            </div>
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">Note (sirf admin)</span>
              <input className={input} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Btn onClick={() => setOpen(false)}>Wapas</Btn>
              <Btn kind="primary" type="submit" loading={saving}>
                Save
              </Btn>
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        <ConfirmBox
          text={
            <>
              Code <b>{deleting.code}</b> delete karein? (Pehle ki payments ka record rehta hai.)
            </>
          }
          confirmLabel="Delete"
          danger
          onConfirm={() => remove(deleting)}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
