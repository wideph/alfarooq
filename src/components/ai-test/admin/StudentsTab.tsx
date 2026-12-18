"use client";

import { useCallback, useEffect, useState } from "react";
import { KeyRound, Pencil, PlusCircle, RefreshCw, Search, Trash2 } from "lucide-react";
import {
  Badge,
  Btn,
  ConfirmBox,
  Empty,
  Modal,
  Spinner,
  api,
  errorText,
  fmtDate,
  input,
  type Notify,
} from "@/components/ai-test/admin/shared";

type StudentRow = {
  id: string;
  email: string;
  name: string;
  fatherName: string;
  diplomaTypeName: string;
  technologyName: string;
  level: number | null;
  testAllowed: boolean;
  retakeBlocked: boolean;
  isActive: boolean;
  resultStatus: string;
  resultReason: string;
  resultAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  payments: Array<{ status: string; amountDue: number; attemptsAllowed: number; attemptsUsed: number; discountCode: string }>;
  _count: { attempts: number };
};

function resultBadge(status: string) {
  if (status === "passed") return <Badge tone="green">Pass</Badge>;
  if (status === "failed") return <Badge tone="red">Fail</Badge>;
  if (status === "pending") return <Badge tone="amber">Review baqi</Badge>;
  return <Badge>Abhi test nahi</Badge>;
}

function Toggle({ checked, onChange, disabled, label }: { checked: boolean; onChange: (value: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <label className={`flex items-center gap-1.5 text-xs ${disabled ? "opacity-60" : "cursor-pointer"}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}

export default function StudentsTab({ canWrite, notify }: { canWrite: boolean; notify: Notify }) {
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<StudentRow[] | null>(null);
  const [busyId, setBusyId] = useState("");
  const [passwordFor, setPasswordFor] = useState<StudentRow | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [editing, setEditing] = useState<StudentRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editFather, setEditFather] = useState("");
  const [editLevel, setEditLevel] = useState<number | null>(null);
  const [levels, setLevels] = useState<Array<{ level: number; name: string }>>([]);
  const [deleting, setDeleting] = useState<StudentRow | null>(null);

  const load = useCallback(async () => {
    setRows(null);
    try {
      const data = await api<{ students: StudentRow[] }>(`/api/admin/ai-test/students?q=${encodeURIComponent(query)}`);
      setRows(data.students);
    } catch (err) {
      notify(errorText(err), "error");
      setRows([]);
    }
  }, [query, notify]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api<{ levels: Array<{ level: number; name: string }> }>("/api/admin/ai-test/levels")
      .then((data) => setLevels(data.levels))
      .catch(() => setLevels([]));
  }, []);

  const levelName = (level: number | null) =>
    level ? levels.find((item) => item.level === level)?.name || `Level ${level}` : "Level nahi chuna";

  async function patch(student: StudentRow, body: Record<string, unknown>, message: string) {
    setBusyId(student.id);
    try {
      await api(`/api/admin/ai-test/students/${student.id}`, { method: "PATCH", body });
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

  async function remove(student: StudentRow) {
    setBusyId(student.id);
    try {
      await api(`/api/admin/ai-test/students/${student.id}`, { method: "DELETE" });
      notify("Student delete ho gaya");
      setDeleting(null);
      load();
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div>
      <form
        className="mb-4 flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setQuery(q.trim());
        }}
      >
        <input className={`${input} max-w-sm`} placeholder="Naam / walid / email / technology" value={q} onChange={(event) => setQ(event.target.value)} />
        <Btn type="submit">
          <Search className="h-4 w-4" /> Talash
        </Btn>
        <Btn kind="ghost" onClick={load} title="Refresh">
          <RefreshCw className="h-4 w-4" />
        </Btn>
      </form>

      {!rows && <Spinner />}
      {rows && rows.length === 0 && <Empty>Koi student nahi.</Empty>}
      <div className="space-y-3">
        {rows?.map((student) => {
          const payment = student.payments[0];
          const busy = busyId === student.id;
          return (
            <div key={student.id} className={`rounded-2xl border p-4 ${student.isActive ? "border-slate-200" : "border-red-200 bg-red-50/40"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-900">
                    {student.name} <span className="text-sm font-normal text-slate-500">s/o {student.fatherName}</span>
                  </div>
                  <div className="text-xs text-slate-500">{student.email}</div>
                  <div className="text-xs text-slate-600">
                    {student.diplomaTypeName} — <b>{student.technologyName}</b> ·{" "}
                    <span className={student.level ? "font-semibold text-primary-700" : "text-amber-700"}>{levelName(student.level)}</span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Register: {fmtDate(student.createdAt, false)} · Login: {fmtDate(student.lastLoginAt)} · Tests: {student._count.attempts}
                  </div>
                </div>
                <div className="space-y-1 text-right text-xs">
                  <div>{resultBadge(student.resultStatus)}</div>
                  {student.resultStatus === "failed" && student.resultReason && (
                    <div className="max-w-xs text-red-600">{student.resultReason}</div>
                  )}
                  <div className="text-slate-600">
                    Payment:{" "}
                    {payment ? (
                      <>
                        {payment.status} · Rs {payment.amountDue}
                        {payment.discountCode ? ` (${payment.discountCode})` : ""}
                        {payment.status === "approved" ? ` · attempts ${payment.attemptsUsed}/${payment.attemptsAllowed}` : ""}
                      </>
                    ) : (
                      "—"
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3">
                <Toggle
                  label="Test allowed"
                  checked={student.testAllowed}
                  disabled={!canWrite || busy}
                  onChange={(value) => patch(student, { testAllowed: value }, value ? "Test allow" : "Test ki ijazat band")}
                />
                <Toggle
                  label="Dobara test band"
                  checked={student.retakeBlocked}
                  disabled={!canWrite || busy}
                  onChange={(value) => patch(student, { retakeBlocked: value }, value ? "Dobara test band" : "Dobara test khul gaya")}
                />
                <Toggle
                  label="Account active"
                  checked={student.isActive}
                  disabled={!canWrite || busy}
                  onChange={(value) => patch(student, { isActive: value }, value ? "Account active" : "Account band")}
                />
                {canWrite && (
                  <div className="ml-auto flex flex-wrap gap-1">
                    <Btn
                      kind="ghost"
                      title="Ek aur moqa (payment ke attempts +1, ya bina slip ijazat)"
                      loading={busy}
                      onClick={() => patch(student, { action: "grantAttempt" }, "Ek aur moqa de diya — Click to Test nazar aayega")}
                    >
                      <PlusCircle className="h-4 w-4" /> Moqa
                    </Btn>
                    <Btn kind="ghost" title="Password badlein" onClick={() => setPasswordFor(student)}>
                      <KeyRound className="h-4 w-4" />
                    </Btn>
                    <Btn
                      kind="ghost"
                      title="Naam / level theek karein"
                      onClick={() => {
                        setEditing(student);
                        setEditName(student.name);
                        setEditFather(student.fatherName);
                        setEditLevel(student.level);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Btn>
                    <Btn kind="ghost" title="Delete" onClick={() => setDeleting(student)}>
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Btn>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {passwordFor && (
        <Modal title={`Naya password — ${passwordFor.name}`} onClose={() => setPasswordFor(null)}>
          <p className="mb-3 text-xs text-slate-500">
            Student ne password badalne ke liye email kiya ho to yahan naya password set kar ke usay bata dein.
          </p>
          <input className={input} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="Kam az kam 6 huroof" />
          <div className="mt-4 flex justify-end gap-2">
            <Btn onClick={() => setPasswordFor(null)}>Wapas</Btn>
            <Btn
              kind="primary"
              loading={busyId === passwordFor.id}
              onClick={async () => {
                if (await patch(passwordFor, { action: "password", newPassword }, "Password badal gaya")) {
                  setPasswordFor(null);
                  setNewPassword("");
                }
              }}
            >
              Save
            </Btn>
          </div>
        </Modal>
      )}

      {editing && (
        <Modal title="Naam / level theek karein" onClose={() => setEditing(null)}>
          <div className="space-y-3">
            <input className={input} dir="auto" value={editName} onChange={(event) => setEditName(event.target.value)} placeholder="Naam" />
            <input className={input} dir="auto" value={editFather} onChange={(event) => setEditFather(event.target.value)} placeholder="Walid ka naam" />
            {levels.length > 0 && (
              <label className="block text-sm">
                <span className="mb-1 block font-semibold text-slate-700">Level (agle test se lagu)</span>
                <select
                  className={input}
                  value={editLevel ?? ""}
                  onChange={(event) => setEditLevel(event.target.value ? Number(event.target.value) : null)}
                >
                  <option value="">— Level nahi chuna —</option>
                  {levels.map((item) => (
                    <option key={item.level} value={item.level}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Btn onClick={() => setEditing(null)}>Wapas</Btn>
            <Btn
              kind="primary"
              loading={busyId === editing.id}
              onClick={async () => {
                const body: Record<string, unknown> = { name: editName, fatherName: editFather };
                if (editLevel) body.level = editLevel;
                if (await patch(editing, body, "Save ho gaya")) setEditing(null);
              }}
            >
              Save
            </Btn>
          </div>
        </Modal>
      )}

      {deleting && (
        <ConfirmBox
          text={
            <>
              <b>{deleting.name}</b> ({deleting.email}) aur us ki tamam payments, slips, tests aur recordings hamesha ke liye delete ho
              jayengi. Jari rakhein?
            </>
          }
          confirmLabel="Delete"
          danger
          busy={busyId === deleting.id}
          onConfirm={() => remove(deleting)}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
