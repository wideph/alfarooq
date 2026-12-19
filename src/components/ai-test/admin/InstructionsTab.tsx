"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import {
  Badge,
  Btn,
  ConfirmBox,
  Empty,
  Modal,
  Spinner,
  TranslationEditor,
  api,
  errorText,
  input,
  toLangMap,
  type LangMap,
  type Notify,
} from "@/components/ai-test/admin/shared";

type Instruction = { id: string; text: string; i18n: unknown; sortOrder: number; isActive: boolean };

const TEXT_FIELD = [{ key: "text", label: "Hidayat", multiline: true }];

const urduArea = `${input} min-h-28 text-base leading-9`;

export default function InstructionsTab({ canWrite, notify }: { canWrite: boolean; notify: Notify }) {
  const [items, setItems] = useState<Instruction[] | null>(null);
  const [newText, setNewText] = useState("");
  const [newI18n, setNewI18n] = useState<LangMap>({});
  const [editing, setEditing] = useState<Instruction | null>(null);
  const [editText, setEditText] = useState("");
  const [editI18n, setEditI18n] = useState<LangMap>({});
  const [deleting, setDeleting] = useState<Instruction | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems((await api<{ instructions: Instruction[] }>("/api/admin/ai-test/instructions")).instructions);
    } catch (err) {
      notify(errorText(err), "error");
      setItems([]);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  async function run(task: () => Promise<unknown>, message?: string) {
    setBusy(true);
    try {
      await task();
      if (message) notify(message);
      await load();
      return true;
    } catch (err) {
      notify(errorText(err), "error");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function move(index: number, delta: number) {
    if (!items) return;
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setItems(copy);
    run(() => api("/api/admin/ai-test/instructions", { method: "PUT", body: { ids: copy.map((item) => item.id) } }));
  }

  if (!items) return <Spinner />;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Ye hidayat student ko portal ke pehle page aur test se pehle (isi tarteeb se) nazar aati hain — student ki chuni zaban (Urdu / English /
        Arabic) mein. Asal text Urdu; English / Arabic tarjuma khali ho to Urdu hi dikhegi. Upar / neeche se tarteeb badlein, &quot;Band&quot; se
        chhupayein.
      </p>

      {items.length === 0 && <Empty>Koi hidayat nahi.</Empty>}
      <ol className="space-y-2">
        {items.map((item, index) => (
          <li key={item.id} className={`flex gap-3 rounded-2xl border p-3 ${item.isActive ? "border-slate-200" : "border-slate-200 bg-slate-50 opacity-70"}`}>
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary-600 text-xs font-bold text-white">{index + 1}</span>
            <div className="flex-1 space-y-1.5">
              <p dir="rtl" className="urdu-text whitespace-pre-line text-base text-slate-800">
                {item.text}
              </p>
              {(() => {
                const map = toLangMap(item.i18n);
                return (
                  <>
                    {map.en?.text && <p className="whitespace-pre-line text-sm text-slate-600">{map.en.text}</p>}
                    {map.ar?.text && (
                      <p dir="rtl" className="whitespace-pre-line text-sm text-slate-600">
                        {map.ar.text}
                      </p>
                    )}
                    {(!map.en?.text || !map.ar?.text) && (
                      <p className="text-xs font-semibold text-amber-700">
                        Tarjuma baqi: {[!map.en?.text && "English", !map.ar?.text && "Arabic"].filter(Boolean).join(", ")}
                      </p>
                    )}
                  </>
                );
              })()}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              {!item.isActive && <Badge>Band</Badge>}
              {canWrite && (
                <div className="flex gap-0.5">
                  <Btn kind="ghost" title="Upar" disabled={busy || index === 0} onClick={() => move(index, -1)}>
                    <ArrowUp className="h-4 w-4" />
                  </Btn>
                  <Btn kind="ghost" title="Neeche" disabled={busy || index === items.length - 1} onClick={() => move(index, 1)}>
                    <ArrowDown className="h-4 w-4" />
                  </Btn>
                  <Btn kind="ghost" onClick={() => run(() => api(`/api/admin/ai-test/instructions/${item.id}`, { method: "PATCH", body: { isActive: !item.isActive } }))}>
                    {item.isActive ? "Band" : "Chalu"}
                  </Btn>
                  <Btn kind="ghost" title="Edit" onClick={() => { setEditing(item); setEditText(item.text); setEditI18n(toLangMap(item.i18n)); }}>
                    <Pencil className="h-4 w-4" />
                  </Btn>
                  <Btn kind="ghost" title="Delete" onClick={() => setDeleting(item)}>
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Btn>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>

      {canWrite && (
        <div className="rounded-2xl border border-dashed border-slate-300 p-4">
          <p className="mb-2 text-sm font-semibold text-slate-700">Nayi hidayat (aakhir mein judegi)</p>
          <textarea dir="rtl" className={`${urduArea} urdu-text`} value={newText} onChange={(event) => setNewText(event.target.value)} placeholder="یہاں اردو میں ہدایت لکھیں…" />
          <div className="mt-3">
            <TranslationEditor fields={TEXT_FIELD} source={{ text: newText }} value={newI18n} onChange={setNewI18n} notify={notify} />
          </div>
          <div className="mt-2">
            <Btn
              kind="primary"
              loading={busy}
              onClick={() =>
                newText.trim() &&
                run(() => api("/api/admin/ai-test/instructions", { method: "POST", body: { text: newText, i18n: newI18n } }), "Hidayat add").then(
                  (ok) => {
                    if (!ok) return;
                    setNewText("");
                    setNewI18n({});
                  }
                )
              }
            >
              <Plus className="h-4 w-4" /> Add
            </Btn>
          </div>
        </div>
      )}

      {editing && (
        <Modal title="Hidayat edit" onClose={() => setEditing(null)} wide>
          <textarea dir="rtl" className={`${urduArea} urdu-text`} value={editText} onChange={(event) => setEditText(event.target.value)} />
          <div className="mt-3">
            <TranslationEditor fields={TEXT_FIELD} source={{ text: editText }} value={editI18n} onChange={setEditI18n} notify={notify} />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Btn onClick={() => setEditing(null)}>Wapas</Btn>
            <Btn
              kind="primary"
              loading={busy}
              onClick={() =>
                run(() => api(`/api/admin/ai-test/instructions/${editing.id}`, { method: "PATCH", body: { text: editText, i18n: { en: { text: editI18n.en?.text || "" }, ar: { text: editI18n.ar?.text || "" } } } }), "Save").then(
                  (ok) => ok && setEditing(null)
                )
              }
            >
              Save
            </Btn>
          </div>
        </Modal>
      )}

      {deleting && (
        <ConfirmBox
          text="Ye hidayat delete karein?"
          confirmLabel="Delete"
          danger
          busy={busy}
          onConfirm={() =>
            run(() => api(`/api/admin/ai-test/instructions/${deleting.id}`, { method: "DELETE" }), "Delete ho gayi").then(() => setDeleting(null))
          }
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
