"use client";

import { useCallback, useEffect, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import {
  Badge,
  Btn,
  ConfirmBox,
  Spinner,
  TranslationEditor,
  api,
  errorText,
  input,
  toLangMap,
  type LangMap,
  type Notify,
} from "@/components/ai-test/admin/shared";

type Level = {
  level: number;
  name: string;
  studentNote: string;
  difficulty: string;
  shortCount: number;
  mcqCount: number;
  isActive: boolean;
  i18n: unknown;
  students: number;
  attempts: number;
};
type Draft = Pick<Level, "name" | "studentNote" | "difficulty" | "shortCount" | "mcqCount"> & { i18n: LangMap };

const LEVEL_TEXT_FIELDS = [
  { key: "name", label: "Naam" },
  { key: "studentNote", label: "Student ke liye wazahat", multiline: true },
];

// Sirf en / ar ke name + studentNote (save aur muqabla dono isi se).
function i18nBody(map: LangMap) {
  const pick = (locale: "en" | "ar") => ({ name: map[locale]?.name || "", studentNote: map[locale]?.studentNote || "" });
  return { en: pick("en"), ar: pick("ar") };
}
type LevelsResponse = { levels: Level[]; limits: { shortMax: number; mcqMax: number } };

const TONES = ["green", "green", "blue", "amber", "red"] as const;

function toDraft(level: Level): Draft {
  return {
    name: level.name,
    studentNote: level.studentNote,
    difficulty: level.difficulty,
    shortCount: level.shortCount,
    mcqCount: level.mcqCount,
    i18n: toLangMap(level.i18n),
  };
}

function sameDraft(a: Draft, b: Draft) {
  const keys = ["name", "studentNote", "difficulty", "shortCount", "mcqCount"] as const;
  return (
    keys.every((key) => String(a[key]).trim() === String(b[key]).trim()) &&
    JSON.stringify(i18nBody(a.i18n)) === JSON.stringify(i18nBody(b.i18n))
  );
}

export default function LevelsTab({ canWrite, notify }: { canWrite: boolean; notify: Notify }) {
  const [data, setData] = useState<LevelsResponse | null>(null);
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [busy, setBusy] = useState<number | null>(null);
  const [resetting, setResetting] = useState<Level | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await api<LevelsResponse>("/api/admin/ai-test/levels");
      setData(result);
      setDrafts(Object.fromEntries(result.levels.map((level) => [level.level, toDraft(level)])));
    } catch (err) {
      notify(errorText(err), "error");
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  async function patch(level: Level, body: Record<string, unknown>, message: string) {
    setBusy(level.level);
    try {
      await api(`/api/admin/ai-test/levels/${level.level}`, { method: "PATCH", body });
      notify(message);
      await load();
      return true;
    } catch (err) {
      notify(errorText(err), "error");
      return false;
    } finally {
      setBusy(null);
    }
  }

  if (!data) return <Spinner />;

  const setDraft = (level: number, patchValue: Partial<Draft>) =>
    setDrafts((current) => ({ ...current, [level]: { ...current[level], ...patchValue } }));

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-sky-50 p-4 text-sm leading-6 text-sky-900">
        <p>
          <b>Level 1</b> sab se aasaan aur sab se kam sawal, <b>Level 5</b> sab se mushkil aur sab se zyada sawal. Student register par apna
          level khud chunta hai (test se pehle ya fail ke baad dashboard se badal bhi sakta hai). Har test ke saath admin ko us ka level
          nazar aata hai.
        </p>
        <p className="mt-2">
          AI ko har level ki <b>mushkil ki hidayat</b> aur <b>sawalon ki tadaad</b> jaati hai; AI hamesha Pakistan ke taleemi nizam (DAE
          boards, TEVTA / NAVTTC) ke mutabiq sawal banata hai. Zyada sawal = AI ko zyada waqt. Kisi level ka namoona dekhne ke liye:
          Diploma / Technology tab → <b>AI check</b> → level chunein.
        </p>
      </div>

      {data.levels.map((level, index) => {
        const draft = drafts[level.level] || toDraft(level);
        const dirty = !sameDraft(draft, toDraft(level));
        const total = draft.shortCount + draft.mcqCount;
        const previous = index > 0 ? drafts[level.level - 1] : null;
        const notMore = previous && total <= previous.shortCount + previous.mcqCount;
        const isBusy = busy === level.level;
        return (
          <div
            key={level.level}
            className={`rounded-2xl border p-4 ${level.isActive ? "border-slate-200" : "border-slate-200 bg-slate-50 opacity-80"}`}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={TONES[index] ?? "slate"}>Level {level.level}</Badge>
                <span className="font-bold text-slate-900" dir="auto">
                  {level.name}
                </span>
                {!level.isActive && <Badge>Band — student ko nazar nahi aata</Badge>}
                <span className="text-xs text-slate-500">
                  {level.students} students · {level.attempts} tests
                </span>
              </div>
              {canWrite && (
                <div className="flex gap-1">
                  <Btn
                    kind="ghost"
                    disabled={isBusy}
                    onClick={() => patch(level, { isActive: !level.isActive }, level.isActive ? "Level band" : "Level chalu")}
                  >
                    {level.isActive ? "Band" : "Chalu"}
                  </Btn>
                  <Btn kind="ghost" title="Default wapas" disabled={isBusy} onClick={() => setResetting(level)}>
                    <RotateCcw className="h-4 w-4" /> Default
                  </Btn>
                </div>
              )}
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1 block font-semibold text-slate-700">Student ko naam</span>
                <input
                  className={`${input} urdu-text`}
                  dir="rtl"
                  value={draft.name}
                  disabled={!canWrite}
                  onChange={(event) => setDraft(level.level, { name: event.target.value })}
                />
              </label>
              <div className="grid grid-cols-3 gap-2">
                <label className="block text-sm">
                  <span className="mb-1 block font-semibold text-slate-700">Zabani sawal</span>
                  <input
                    className={input}
                    type="number"
                    min={1}
                    max={data.limits.shortMax}
                    value={draft.shortCount}
                    disabled={!canWrite}
                    onChange={(event) => setDraft(level.level, { shortCount: Number(event.target.value) })}
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block font-semibold text-slate-700">MCQs</span>
                  <input
                    className={input}
                    type="number"
                    min={1}
                    max={data.limits.mcqMax}
                    value={draft.mcqCount}
                    disabled={!canWrite}
                    onChange={(event) => setDraft(level.level, { mcqCount: Number(event.target.value) })}
                  />
                </label>
                <div className="text-sm">
                  <span className="mb-1 block font-semibold text-slate-700">Kul</span>
                  <div className="rounded-xl bg-slate-100 px-3 py-2 font-bold text-slate-800">{total}</div>
                </div>
              </div>
              <label className="block text-sm">
                <span className="mb-1 block font-semibold text-slate-700">Student ke liye wazahat (kis qabiliyat wale ye level chunein)</span>
                <textarea
                  className={`${input} urdu-text min-h-20`}
                  dir="rtl"
                  value={draft.studentNote}
                  disabled={!canWrite}
                  onChange={(event) => setDraft(level.level, { studentNote: event.target.value })}
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-semibold text-slate-700">AI ke liye mushkil ki hidayat (English behtar)</span>
                <textarea
                  className={`${input} min-h-20`}
                  dir="ltr"
                  value={draft.difficulty}
                  disabled={!canWrite}
                  onChange={(event) => setDraft(level.level, { difficulty: event.target.value })}
                  placeholder="Misal: Medium. Second-year DAE level: working principles, simple calculations…"
                />
              </label>
            </div>
            <div className="mt-3">
              <TranslationEditor
                fields={LEVEL_TEXT_FIELDS}
                source={{ name: draft.name, studentNote: draft.studentNote }}
                value={draft.i18n}
                onChange={(next) => setDraft(level.level, { i18n: next })}
                disabled={!canWrite}
                notify={notify}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              {canWrite && (
                <Btn
                  kind="primary"
                  loading={isBusy}
                  disabled={!dirty}
                  onClick={() => patch(level, { ...draft, i18n: i18nBody(draft.i18n) }, `Level ${level.level} save ho gaya`)}
                >
                  <Save className="h-4 w-4" /> Save
                </Btn>
              )}
              {dirty && <span className="text-xs font-semibold text-amber-700">Tabdeeli save nahi hui</span>}
              {notMore && (
                <span className="text-xs text-amber-700">
                  Note: is level ke kul sawal Level {level.level - 1} se zyada nahi — aam tor par har agle level mein zyada sawal hone chahiye.
                </span>
              )}
            </div>
          </div>
        );
      })}

      {resetting && (
        <ConfirmBox
          text={
            <>
              <b>Level {resetting.level}</b> ka naam, wazahat (teeno zabanon mein), AI hidayat aur sawalon ki tadaad default par wapas? (Band / chalu wesa hi
              rahega.)
            </>
          }
          confirmLabel="Default karein"
          busy={busy === resetting.level}
          onConfirm={() => patch(resetting, { reset: true }, `Level ${resetting.level} default par`).then(() => setResetting(null))}
          onCancel={() => setResetting(null)}
        />
      )}
    </div>
  );
}
