"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import {
  ADMIN_LOCALES,
  Badge,
  Btn,
  ConfirmBox,
  Empty,
  LOCALE_LABELS,
  Modal,
  Spinner,
  TranslationEditor,
  api,
  errorText,
  input,
  toLangMap,
  type AdminLocale,
  type LangMap,
  type Notify,
} from "@/components/ai-test/admin/shared";

type Technology = { id: string; name: string; i18n: unknown; aiTopics: string; isActive: boolean; sortOrder: number };
type Diploma = {
  id: string;
  name: string;
  i18n: unknown;
  isActive: boolean;
  technologies: Technology[];
  _count: { students: number };
};
type Preview = {
  shortQuestions: Array<{ question: string; expectedAnswer: string }>;
  mcqs: Array<{ question: string; options: string[]; correctIndex: number }>;
  provider: string;
  model: string;
  level: number;
  levelName: string;
  language: AdminLocale;
  ms: number;
  reviewText?: string;
  review?: { notes: Array<{ part: string; question: string; reason: string }> };
};

const NAME_FIELD = [{ key: "name", label: "Naam" }];

// Diploma ka shoba (i18n JSON ke andar "field") — medical ke certificate par "ye license nahi" wali line chhapti hai.
type ProgramField = "technical" | "medical";
function fieldOf(i18n: unknown): ProgramField {
  return i18n && typeof i18n === "object" && (i18n as { field?: unknown }).field === "medical" ? "medical" : "technical";
}
const FIELD_HINT =
  "Medical: is diploma ke certificate, verify page aur student ke dashboard par ye line aati hai ke certificate license / qanooni practice ki ijazat nahi. Technical: ye line nahi aati.";

function FieldSelect({ value, onChange, className = "" }: { value: ProgramField; onChange: (value: ProgramField) => void; className?: string }) {
  return (
    <select className={`${input} w-auto ${className}`} value={value} onChange={(event) => onChange(event.target.value as ProgramField)} title={FIELD_HINT}>
      <option value="technical">Technical</option>
      <option value="medical">Medical / sehat</option>
    </select>
  );
}

// Teeno zabanon ke naam (khali = asal naam) — save ke liye.
function nameBody(map: LangMap) {
  return Object.fromEntries(ADMIN_LOCALES.map((locale) => [locale, { name: map[locale]?.name || "" }]));
}

function NameTranslations({ value }: { value: unknown }) {
  const map = toLangMap(value);
  const missing = ADMIN_LOCALES.filter((locale) => !map[locale]?.name);
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
      {ADMIN_LOCALES.filter((locale) => map[locale]?.name).map((locale) => (
        <span key={locale} dir="auto">
          {locale.toUpperCase()}: {map[locale]?.name}
        </span>
      ))}
      {missing.length > 0 && <span className="font-semibold text-amber-700">Naam ka tarjuma baqi: {missing.map((locale) => locale.toUpperCase()).join(", ")}</span>}
    </div>
  );
}

function moved<T extends { id: string }>(list: T[], index: number, delta: number) {
  const target = index + delta;
  if (target < 0 || target >= list.length) return null;
  const copy = [...list];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy.map((item) => item.id);
}

export default function CatalogTab({ canWrite, notify }: { canWrite: boolean; notify: Notify }) {
  const [diplomas, setDiplomas] = useState<Diploma[] | null>(null);
  const [newDiploma, setNewDiploma] = useState("");
  const [newField, setNewField] = useState<ProgramField>("technical");
  const [editField, setEditField] = useState<ProgramField>("technical");
  const [newTech, setNewTech] = useState<Record<string, string>>({});
  const [editDiploma, setEditDiploma] = useState<Diploma | null>(null);
  const [editTech, setEditTech] = useState<Technology | null>(null);
  const [editName, setEditName] = useState("");
  const [editTopics, setEditTopics] = useState("");
  const [editI18n, setEditI18n] = useState<LangMap>({});
  const [deleting, setDeleting] = useState<{ kind: "diploma" | "tech"; id: string; name: string } | null>(null);
  const [preview, setPreview] = useState<{
    tech: Technology;
    level: number;
    language: AdminLocale;
    data: Preview | null;
    error: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  // Fehrist lambi hai (boards ke tamam courses) — har diploma ki technologies band rehti hain; talash se foran milti hain.
  const [query, setQuery] = useState("");
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set());

  const load = useCallback(async () => {
    try {
      setDiplomas((await api<{ diplomas: Diploma[] }>("/api/admin/ai-test/diplomas")).diplomas);
    } catch (err) {
      notify(errorText(err), "error");
      setDiplomas([]);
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

  async function runPreview(tech: Technology, level = 1, language: AdminLocale = "ur") {
    setPreview({ tech, level, language, data: null, error: "" });
    const same = (current: typeof preview) =>
      current && current.level === level && current.language === language && current.tech.id === tech.id;
    try {
      const data = await api<Preview>("/api/admin/ai-test/ai-preview", {
        method: "POST",
        body: { technologyId: tech.id, level, language },
      });
      setPreview((current) => (same(current) ? { tech, level, language, data, error: "" } : current));
    } catch (err) {
      const error = errorText(err);
      setPreview((current) => (same(current) ? { tech, level, language, data: null, error } : current));
    }
  }

  if (!diplomas) return <Spinner />;

  return (
    <div className="space-y-5">
      {canWrite && (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!newDiploma.trim()) return;
            run(() => api("/api/admin/ai-test/diplomas", { method: "POST", body: { name: newDiploma, field: newField } }), "Diploma type add").then(
              (ok) => {
                if (!ok) return;
                setNewDiploma("");
                setNewField("technical");
              }
            );
          }}
        >
          <input className={`${input} max-w-sm`} value={newDiploma} onChange={(event) => setNewDiploma(event.target.value)} placeholder="Naya diploma type (misal: DAE, DIT, Nursing…)" />
          <FieldSelect value={newField} onChange={setNewField} />
          <Btn kind="primary" type="submit" loading={busy}>
            <Plus className="h-4 w-4" /> Diploma add
          </Btn>
        </form>
      )}

      {diplomas.length === 0 && <Empty>Abhi koi diploma type nahi. Pehle diploma add karein, phir us mein technologies.</Empty>}

      {diplomas.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <input
            className={`${input} max-w-sm`}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Diploma / technology talash karein (misal: civil, lab)…"
          />
          <span className="text-xs text-slate-500">
            {diplomas.length} diploma · {diplomas.reduce((sum, item) => sum + item.technologies.length, 0)} technologies
          </span>
          <Btn kind="ghost" onClick={() => setOpenIds(openIds.size > 0 ? new Set() : new Set(diplomas.map((item) => item.id)))}>
            {openIds.size > 0 ? "Sab band karein" : "Sab kholein"}
          </Btn>
        </div>
      )}

      {diplomas.map((diploma, diplomaIndex) => {
        const needle = query.trim().toLowerCase();
        const matches = (text: string) => text.toLowerCase().includes(needle);
        const names = (item: { name: string; i18n: unknown }) => `${item.name} ${ADMIN_LOCALES.map((locale) => toLangMap(item.i18n)[locale]?.name || "").join(" ")}`;
        const diplomaHit = !needle || matches(names(diploma));
        const techs = !needle || diplomaHit ? diploma.technologies : diploma.technologies.filter((tech) => matches(names(tech)));
        if (needle && !diplomaHit && techs.length === 0) return null;
        const expanded = needle ? true : openIds.has(diploma.id);
        const toggle = () =>
          setOpenIds((current) => {
            const next = new Set(current);
            if (next.has(diploma.id)) next.delete(diploma.id);
            else next.add(diploma.id);
            return next;
          });
        return (
        <div key={diploma.id} className={`rounded-2xl border p-4 ${diploma.isActive ? "border-slate-200" : "border-slate-200 bg-slate-50 opacity-80"}`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-base font-bold text-slate-900">{diploma.name}</h4>
                {fieldOf(diploma.i18n) === "medical" ? <Badge tone="amber">Medical</Badge> : <Badge tone="blue">Technical</Badge>}
                {!diploma.isActive && <Badge>Band</Badge>}
                <span className="text-xs text-slate-500">
                  {diploma.technologies.length} technologies · {diploma._count.students} students
                </span>
              </div>
              <NameTranslations value={diploma.i18n} />
            </div>
            {canWrite && (
              <div className="flex gap-1">
                <Btn kind="ghost" title="Upar" disabled={busy || diplomaIndex === 0} onClick={() => {
                  const ids = moved(diplomas, diplomaIndex, -1);
                  if (ids) run(() => api("/api/admin/ai-test/diplomas", { method: "PUT", body: { ids } }));
                }}>
                  <ArrowUp className="h-4 w-4" />
                </Btn>
                <Btn kind="ghost" title="Neeche" disabled={busy || diplomaIndex === diplomas.length - 1} onClick={() => {
                  const ids = moved(diplomas, diplomaIndex, 1);
                  if (ids) run(() => api("/api/admin/ai-test/diplomas", { method: "PUT", body: { ids } }));
                }}>
                  <ArrowDown className="h-4 w-4" />
                </Btn>
                <Btn kind="ghost" onClick={() => run(() => api(`/api/admin/ai-test/diplomas/${diploma.id}`, { method: "PATCH", body: { isActive: !diploma.isActive } }))}>
                  {diploma.isActive ? "Band" : "Chalu"}
                </Btn>
                <Btn kind="ghost" title="Naam / shoba" onClick={() => { setEditDiploma(diploma); setEditName(diploma.name); setEditField(fieldOf(diploma.i18n)); setEditI18n(toLangMap(diploma.i18n)); }}>
                  <Pencil className="h-4 w-4" />
                </Btn>
                <Btn kind="ghost" title="Delete" onClick={() => setDeleting({ kind: "diploma", id: diploma.id, name: diploma.name })}>
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Btn>
              </div>
            )}
          </div>

          {!needle && (
            <button type="button" onClick={toggle} aria-expanded={expanded} className="mb-3 text-sm font-semibold text-teal-700 hover:underline">
              {expanded ? "▾ Technologies band karein" : `▸ ${diploma.technologies.length} technologies dekhein / add karein`}
            </button>
          )}

          {expanded && (
          <ul className="space-y-2">
            {techs.map((tech) => {
              const techIndex = diploma.technologies.indexOf(tech);
              const group = toLangMap(tech.i18n).en?.group;
              return (
              <li key={tech.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                <div>
                  <span className="font-semibold text-slate-800">{tech.name}</span> {!tech.isActive && <Badge>Band</Badge>}
                  {group && <span className="ms-1 text-xs text-slate-400">· {group}</span>}
                  <NameTranslations value={tech.i18n} />
                  {tech.aiTopics && <div className="max-w-xl truncate text-xs text-slate-500">AI topics: {tech.aiTopics}</div>}
                </div>
                <div className="flex gap-1">
                  {canWrite && (
                    <>
                      <Btn kind="ghost" title="Upar" disabled={busy || techIndex === 0} onClick={() => {
                        const ids = moved(diploma.technologies, techIndex, -1);
                        if (ids) run(() => api("/api/admin/ai-test/technologies", { method: "PUT", body: { ids } }));
                      }}>
                        <ArrowUp className="h-4 w-4" />
                      </Btn>
                      <Btn kind="ghost" title="Neeche" disabled={busy || techIndex === diploma.technologies.length - 1} onClick={() => {
                        const ids = moved(diploma.technologies, techIndex, 1);
                        if (ids) run(() => api("/api/admin/ai-test/technologies", { method: "PUT", body: { ids } }));
                      }}>
                        <ArrowDown className="h-4 w-4" />
                      </Btn>
                      <Btn kind="ghost" onClick={() => run(() => api(`/api/admin/ai-test/technologies/${tech.id}`, { method: "PATCH", body: { isActive: !tech.isActive } }))}>
                        {tech.isActive ? "Band" : "Chalu"}
                      </Btn>
                      <Btn kind="ghost" title="Edit" onClick={() => { setEditTech(tech); setEditName(tech.name); setEditTopics(tech.aiTopics); setEditI18n(toLangMap(tech.i18n)); }}>
                        <Pencil className="h-4 w-4" />
                      </Btn>
                      <Btn kind="ghost" title="Delete" onClick={() => setDeleting({ kind: "tech", id: tech.id, name: tech.name })}>
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Btn>
                      <Btn kind="ghost" title="AI kaise sawal banata hai — check" onClick={() => runPreview(tech)}>
                        <Sparkles className="h-4 w-4 text-violet-600" /> AI check
                      </Btn>
                    </>
                  )}
                </div>
              </li>
              );
            })}
            {diploma.technologies.length === 0 && <li className="text-xs text-slate-500">Is diploma mein abhi koi technology nahi (student ko ye diploma nazar nahi aayega).</li>}
          </ul>
          )}

          {canWrite && expanded && (
            <form
              className="mt-3 flex flex-wrap gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const name = (newTech[diploma.id] || "").trim();
                if (!name) return;
                run(() => api("/api/admin/ai-test/technologies", { method: "POST", body: { diplomaTypeId: diploma.id, name } }), "Technology add").then(
                  (ok) => ok && setNewTech({ ...newTech, [diploma.id]: "" })
                );
              }}
            >
              <input
                className={`${input} max-w-xs`}
                value={newTech[diploma.id] || ""}
                onChange={(event) => setNewTech({ ...newTech, [diploma.id]: event.target.value })}
                placeholder="Nayi technology"
              />
              <Btn type="submit" loading={busy}>
                <Plus className="h-4 w-4" /> Technology add
              </Btn>
            </form>
          )}
        </div>
        );
      })}

      {editDiploma && (
        <Modal title="Diploma ka naam aur shoba" onClose={() => setEditDiploma(null)} wide>
          <input className={input} value={editName} onChange={(event) => setEditName(event.target.value)} />
          <label className="mt-3 block text-sm">
            <span className="mb-1 block font-semibold text-slate-700">Shoba</span>
            <FieldSelect value={editField} onChange={setEditField} />
            <span className="mt-1 block text-xs leading-5 text-slate-500">
              {FIELD_HINT} Shoba badalne ke baad pehle se jari certificates par Certificates tab → &quot;Details refresh&quot; karein.
            </span>
          </label>
          <div className="mt-3">
            <TranslationEditor
              fields={NAME_FIELD}
              source={{ name: editName }}
              value={editI18n}
              onChange={setEditI18n}
              locales={[...ADMIN_LOCALES]}
              notify={notify}
              hint="Student ko us ki chuni zaban mein yahi naam (registration, dashboard aur certificate par). Khali = upar wala asal naam."
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Btn onClick={() => setEditDiploma(null)}>Wapas</Btn>
            <Btn kind="primary" loading={busy} onClick={() =>
              run(() => api(`/api/admin/ai-test/diplomas/${editDiploma.id}`, { method: "PATCH", body: { name: editName, field: editField, i18n: nameBody(editI18n) } }), "Save").then((ok) => ok && setEditDiploma(null))
            }>
              Save
            </Btn>
          </div>
        </Modal>
      )}

      {editTech && (
        <Modal title="Technology edit" onClose={() => setEditTech(null)} wide>
          <div className="space-y-3 text-sm">
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">Naam</span>
              <input className={input} value={editName} onChange={(event) => setEditName(event.target.value)} />
            </label>
            <TranslationEditor
              fields={NAME_FIELD}
              source={{ name: editName }}
              value={editI18n}
              onChange={setEditI18n}
              locales={[...ADMIN_LOCALES]}
              notify={notify}
              hint="Student ko us ki chuni zaban mein yahi naam (registration, dashboard aur certificate par). Khali = upar wala asal naam."
            />
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">AI ke liye topics / syllabus (optional)</span>
              <textarea
                className={`${input} min-h-24`}
                value={editTopics}
                onChange={(event) => setEditTopics(event.target.value)}
                placeholder="Misal: HTML tags, CSS selectors, basic JavaScript, forms"
              />
              <span className="mt-1 block text-xs text-slate-500">AI sirf in topics se sawal banayega (mushkil student ke level ke mutabiq). Khali = technology ke aam topics (Pakistan ka syllabus).</span>
            </label>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Btn onClick={() => setEditTech(null)}>Wapas</Btn>
            <Btn kind="primary" loading={busy} onClick={() =>
              run(() => api(`/api/admin/ai-test/technologies/${editTech.id}`, { method: "PATCH", body: { name: editName, aiTopics: editTopics, i18n: nameBody(editI18n) } }), "Save").then((ok) => ok && setEditTech(null))
            }>
              Save
            </Btn>
          </div>
        </Modal>
      )}

      {deleting && (
        <ConfirmBox
          text={
            deleting.kind === "diploma" ? (
              <>Diploma <b>{deleting.name}</b> aur us ki tamam technologies delete? (Students ka record naam ke saath rehta hai.) Behtar: &quot;Band&quot; kar dein.</>
            ) : (
              <>Technology <b>{deleting.name}</b> delete? (Students ka record naam ke saath rehta hai.)</>
            )
          }
          confirmLabel="Delete"
          danger
          busy={busy}
          onConfirm={() =>
            run(
              () => api(`/api/admin/ai-test/${deleting.kind === "diploma" ? "diplomas" : "technologies"}/${deleting.id}`, { method: "DELETE" }),
              "Delete ho gaya"
            ).then(() => setDeleting(null))
          }
          onCancel={() => setDeleting(null)}
        />
      )}

      {preview && (
        <Modal title={`AI check — ${preview.tech.name} — Level ${preview.level} — ${preview.language.toUpperCase()}`} onClose={() => setPreview(null)} wide>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-slate-700">Level:</span>
            {[1, 2, 3, 4, 5].map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => runPreview(preview.tech, level, preview.language)}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
                  preview.level === level ? "bg-primary-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {level}
              </button>
            ))}
            <span className="text-xs text-slate-500">1 = sab se aasaan · 5 = sab se mushkil</span>
          </div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-slate-700">Test ki zaban:</span>
            {ADMIN_LOCALES.map((language) => (
              <button
                key={language}
                type="button"
                onClick={() => runPreview(preview.tech, preview.level, language)}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
                  preview.language === language ? "bg-primary-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {LOCALE_LABELS[language]}
              </button>
            ))}
          </div>
          {!preview.data && !preview.error && (
            <div className="py-6 text-center text-sm text-slate-600">
              <Spinner />
              AI sawal bana raha hai (10–45 second)…
            </div>
          )}
          {preview.error && <p className="text-sm text-red-600">{preview.error}</p>}
          {preview.data && (
            <div className="space-y-4 text-sm">
              <p className="text-xs text-slate-500">
                {preview.data.levelName} · {preview.data.shortQuestions.length} zabani + {preview.data.mcqs.length} MCQ · {preview.data.provider} /{" "}
                {preview.data.model} · {(preview.data.ms / 1000).toFixed(1)}s — ye sirf namoona hai, save nahi hota.
              </p>
              {preview.data.reviewText && (
                <div className="rounded-xl bg-violet-50 p-3 text-violet-900">
                  <p className="font-semibold">{preview.data.reviewText}</p>
                  <p className="text-xs">
                    Sawal banne ke baad doosra AI (chief examiner) har sawal parakhta hai: ghalat / be-maani / nisab se bahar / dohraya hua sawal
                    radd ho kar naya banta hai.
                  </p>
                  {(preview.data.review?.notes.length ?? 0) > 0 && (
                    <ul className="mt-2 space-y-1 text-xs">
                      {preview.data.review?.notes.map((note, index) => (
                        <li key={index} dir="auto">
                          <b>Radd:</b> {note.question} — <span dir="ltr">{note.reason}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              <div>
                <h5 className="mb-1 font-bold">Short sawal</h5>
                <ol className="list-decimal space-y-2 ps-5">
                  {preview.data.shortQuestions.map((item, index) => (
                    <li key={index} dir="auto">
                      {item.question}
                      <div className="text-xs text-emerald-700" dir="ltr">Examiner: {item.expectedAnswer}</div>
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <h5 className="mb-1 font-bold">MCQs</h5>
                <ol className="list-decimal space-y-2 ps-5">
                  {preview.data.mcqs.map((mcq, index) => (
                    <li key={index} dir="auto">
                      {mcq.question}
                      <ul className="mt-1 grid gap-1 sm:grid-cols-2">
                        {mcq.options.map((option, optionIndex) => (
                          <li key={optionIndex} className={optionIndex === mcq.correctIndex ? "font-semibold text-emerald-700" : "text-slate-600"}>
                            {String.fromCharCode(65 + optionIndex)}. {option}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              </div>
              <Btn onClick={() => runPreview(preview.tech, preview.level, preview.language)}>
                <Sparkles className="h-4 w-4" /> Dobara banayein
              </Btn>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
