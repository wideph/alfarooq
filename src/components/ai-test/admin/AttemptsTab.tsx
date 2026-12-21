"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Eye, IdCard, Languages, PlayCircle, RefreshCw, Trash2, Video, XCircle } from "lucide-react";
import { refreshAdminCounts, useCountChange } from "@/lib/admin-counts-client";
import {
  Badge,
  Btn,
  Chips,
  ConfirmBox,
  Empty,
  Modal,
  Spinner,
  api,
  errorText,
  fmtBytes,
  fmtDate,
  input,
  type Notify,
} from "@/components/ai-test/admin/shared";

type Status = "submitted" | "passed" | "failed" | "in_progress" | "all";

type AttemptRow = {
  id: string;
  attemptNo: number;
  status: string;
  diplomaTypeName: string;
  technologyName: string;
  level: number | null;
  levelName: string;
  language: string;
  mcqScore: number | null;
  mcqTotal: number;
  incomplete: boolean;
  startedAt: string;
  submittedAt: string | null;
  decidedAt: string | null;
  failReason: string;
  recordingBytes: number;
  recordingDeleted: boolean;
  student: { id: string; name: string; fatherName: string; email: string };
  _count: { chunks: number };
  certificate: { code: string; status: string } | null;
};

const LANGUAGE_LABELS: Record<string, string> = { ur: "Urdu", en: "English", ar: "Arabic" };

export function languageBadge(language: string) {
  return LANGUAGE_LABELS[language] ? <Badge tone="blue">{LANGUAGE_LABELS[language]}</Badge> : null;
}

type Chunk = { id: string; segment: number; seq: number; size: number; mimeType: string };
type AttemptEvent = { seg: number; t: number; type: string; index: number };

type AttemptDetail = AttemptRow & {
  levelDifficulty: string;
  aiProvider: string;
  aiModel: string;
  shortQuestions: Array<{ question: string; expectedAnswer: string }>;
  mcqs: Array<{ question: string; options: string[]; correctIndex: number }>;
  mcqAnswers: Array<number | null>;
  events: AttemptEvent[];
  decidedBy: string | null;
  student: AttemptRow["student"] & {
    diplomaTypeName: string;
    technologyName: string;
    retakeBlocked: boolean;
    resultStatus: string;
  };
  payment: { amountDue: number; discountCode: string; attemptsAllowed: number; attemptsUsed: number } | null;
  chunks: Chunk[];
  certificate: { id: string; code: string; status: string } | null;
};

export function levelBadge(level: number | null) {
  if (!level) return <Badge>Level —</Badge>;
  const tone = level >= 5 ? "red" : level === 4 ? "amber" : level === 3 ? "blue" : "green";
  return <Badge tone={tone}>Level {level}</Badge>;
}

export function statusBadge(status: string, incomplete?: boolean) {
  if (status === "submitted") return <Badge tone="amber">Review baqi{incomplete ? " (adhoora)" : ""}</Badge>;
  if (status === "passed") return <Badge tone="green">Pass</Badge>;
  if (status === "failed") return <Badge tone="red">Fail</Badge>;
  if (status === "in_progress") return <Badge tone="blue">Jari</Badge>;
  return <Badge>{status}</Badge>;
}

function fmtClock(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

// ── Recording: tukde la kar har segment ki ek video ──────────────────────
function RecordingPlayer({
  attemptId,
  chunks,
  seekRef,
}: {
  attemptId: string;
  chunks: Chunk[];
  seekRef: React.MutableRefObject<((seg: number, ms: number) => void) | null>;
}) {
  const [urls, setUrls] = useState<Array<{ segment: number; url: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const videos = useRef<Record<number, HTMLVideoElement | null>>({});

  useEffect(() => {
    return () => urls.forEach((item) => URL.revokeObjectURL(item.url));
  }, [urls]);

  useEffect(() => {
    seekRef.current = (seg: number, ms: number) => {
      const video = videos.current[seg];
      if (!video) return;
      video.scrollIntoView({ behavior: "smooth", block: "center" });
      video.currentTime = ms / 1000;
      void video.play().catch(() => undefined);
    };
    return () => {
      seekRef.current = null;
    };
  }, [seekRef, urls]);

  async function load() {
    setLoading(true);
    setError("");
    setProgress(0);
    try {
      const parts: Blob[] = new Array(chunks.length);
      let done = 0;
      let next = 0;
      const worker = async () => {
        while (next < chunks.length) {
          const index = next;
          next += 1;
          const response = await fetch(`/api/admin/ai-test/attempts/${attemptId}/chunk?chunkId=${chunks[index].id}`);
          if (!response.ok) throw new Error(`Recording ka hissa ${index + 1} nahi mila`);
          parts[index] = await response.blob();
          done += 1;
          setProgress(Math.round((done / chunks.length) * 100));
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
      const segments = [...new Set(chunks.map((chunk) => chunk.segment))].sort((a, b) => a - b);
      setUrls(
        segments.map((segment) => {
          const segmentParts = chunks.flatMap((chunk, index) => (chunk.segment === segment ? [parts[index]] : []));
          const mime = chunks.find((chunk) => chunk.segment === segment)?.mimeType || "video/webm";
          return { segment, url: URL.createObjectURL(new Blob(segmentParts, { type: mime })) };
        })
      );
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }

  if (chunks.length === 0) {
    return <Empty>Is test ki koi recording maujood nahi (delete ho chuki ya upload nahi hui).</Empty>;
  }

  if (urls.length === 0) {
    const total = chunks.reduce((sum, chunk) => sum + chunk.size, 0);
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <p className="mb-3 text-sm text-slate-600">
          Recording: {chunks.length} hisse, {fmtBytes(total)}
        </p>
        {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
        <Btn kind="primary" onClick={load} loading={loading}>
          <Video className="h-4 w-4" /> {loading ? `Load ho rahi hai… ${progress}%` : "Recording dekhein"}
        </Btn>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {urls.map((item, index) => (
        <div key={item.segment}>
          {urls.length > 1 && <p className="mb-1 text-xs font-semibold text-slate-500">Hissa {index + 1} (page reload / resume ke baad naya hissa)</p>}
          <video
            ref={(element) => {
              videos.current[item.segment] = element;
            }}
            src={item.url}
            controls
            playsInline
            className="max-h-[420px] w-full rounded-xl bg-black"
            onLoadedMetadata={(event) => {
              // MediaRecorder webm mein duration nahi hoti — Chrome ko poora parhwa kar duration.
              const video = event.currentTarget;
              if (video.duration === Infinity) {
                video.currentTime = 1e101;
                video.ontimeupdate = () => {
                  video.ontimeupdate = null;
                  video.currentTime = 0;
                };
              }
            }}
          />
        </div>
      ))}
    </div>
  );
}

function AttemptReview({
  attemptId,
  canWrite,
  notify,
  onClose,
  onDecided,
}: {
  attemptId: string;
  canWrite: boolean;
  notify: Notify;
  onClose: () => void;
  onDecided: () => void;
}) {
  const [attempt, setAttempt] = useState<AttemptDetail | null>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<"passed" | "failed" | "">("");
  const [reason, setReason] = useState("");
  const [blockRetake, setBlockRetake] = useState(false);
  const [idChecked, setIdChecked] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const seekRef = useRef<((seg: number, ms: number) => void) | null>(null);

  useEffect(() => {
    api<{ attempt: AttemptDetail }>(`/api/admin/ai-test/attempts/${attemptId}`)
      .then((data) => {
        setAttempt(data.attempt);
        setBlockRetake(data.attempt.student.retakeBlocked);
        if (data.attempt.status === "passed" || data.attempt.status === "failed") {
          setResult(data.attempt.status);
          setReason(data.attempt.failReason);
        }
      })
      .catch((err) => setError(errorText(err)));
  }, [attemptId]);

  async function decide() {
    if (!attempt || !result) return;
    setSaving(true);
    try {
      const data = await api<{ recording: { deleted: number; failed: number }; certificate: string | null; certificateError: string }>(
        `/api/admin/ai-test/attempts/${attempt.id}/decide`,
        { method: "POST", body: { result, failReason: reason, blockRetake: result === "failed" ? blockRetake : false, idChecked } }
      );
      if (data.certificateError) notify(`Natija save — ${data.certificateError}`, "error");
      else
        notify(
          data.recording.failed > 0
            ? `Natija save — recording ke ${data.recording.failed} hisse delete nahi ho sake (dobara declare karein)`
            : data.certificate
              ? `Natija declare — certificate ${data.certificate} jari, recording delete ho gayi`
              : "Natija declare ho gaya, recording delete ho gayi"
        );
      onDecided();
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setSaving(false);
      setConfirming(false);
    }
  }

  const eventFor = (type: string, index: number) =>
    attempt?.events.find((event) => event.type === type && event.index === index) || null;
  // "Purana record delete" ke baad: sawal / jawab aur recording nahi — khulasa, score, natija mehfooz.
  const purged = Boolean(attempt && attempt.shortQuestions.length === 0 && attempt.mcqs.length === 0);

  return (
    <Modal title="Test review" onClose={onClose} wide>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!attempt && !error && <Spinner />}
      {attempt && (
        <div className="space-y-6">
          <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <div>
              <div className="text-lg font-bold text-slate-900">{attempt.student.name}</div>
              <div className="text-slate-600">Walid: {attempt.student.fatherName}</div>
              <div className="text-slate-600">{attempt.student.email}</div>
            </div>
            <div className="space-y-1 text-slate-700">
              <div>
                {attempt.diplomaTypeName} — <b>{attempt.technologyName}</b>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {levelBadge(attempt.level)}
                <b>{attempt.levelName || "Level nahi (purana test)"}</b>
                {languageBadge(attempt.language)}
              </div>
              {attempt.certificate && (
                <div className="font-mono text-xs" dir="ltr">
                  Certificate: {attempt.certificate.code} {attempt.certificate.status === "revoked" && <Badge tone="red">Revoked</Badge>}
                </div>
              )}
              <div>
                Attempt #{attempt.attemptNo} · {statusBadge(attempt.status, attempt.incomplete)}
              </div>
              <div>
                Shuru: {fmtDate(attempt.startedAt)} · Jama: {fmtDate(attempt.submittedAt)}
              </div>
              <div className="text-xs text-slate-500">
                AI: {attempt.aiProvider} / {attempt.aiModel}
              </div>
            </div>
            {attempt.levelDifficulty && (
              <div className="text-xs text-slate-500 sm:col-span-2">
                <span className="font-semibold text-slate-600">AI ko di gayi mushkil ki hidayat:</span> {attempt.levelDifficulty}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-primary-200 bg-primary-50 p-4">
            <span className="text-sm text-primary-900">MCQ score (sirf admin ko):</span>
            <span className="text-2xl font-bold text-primary-700">
              {attempt.mcqScore ?? 0} / {attempt.mcqTotal}
            </span>
            {attempt.incomplete && <Badge tone="amber">Kuch jawab khali / test adhoora</Badge>}
          </div>

          {purged && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              Is test ki <b>recording aur sawal / jawab</b> &quot;Purana record delete&quot; se hata diye gaye hain. Test ka khulasa, score, natija
              {attempt.certificate ? ", certificate" : ""} aur student / payment ka record mehfooz hai.
            </div>
          )}

          <section className={purged ? "hidden" : undefined}>
            <h4 className="mb-2 font-bold text-slate-900">Recording</h4>
            {attempt.recordingDeleted ? (
              <Empty>Natija declare hone par recording delete ho chuki hai.</Empty>
            ) : (
              <>
                <RecordingPlayer attemptId={attempt.id} chunks={attempt.chunks} seekRef={seekRef} />
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                  <IdCard className="h-5 w-5 shrink-0" />
                  <span className="font-semibold">Shanakhti card:</span>
                  {attempt.events.filter((event) => event.type === "id").length === 0 ? (
                    <span>is recording mein card dikhane ka marhala darj nahi (purana test ya student ne chhor diya).</span>
                  ) : (
                    attempt.events
                      .filter((event) => event.type === "id")
                      .map((event, index) => (
                        <Btn key={`${event.seg}-${event.t}`} onClick={() => seekRef.current?.(event.seg, event.t)}>
                          <PlayCircle className="h-4 w-4" /> Card dekhein{index > 0 ? ` (hissa ${event.seg + 1})` : ""}
                        </Btn>
                      ))
                  )}
                  <span className="text-xs">Naam aur chehra card se milayein — har hisse (dobara judne) par card dobara dikhaya jata hai.</span>
                </div>
                {attempt.events.some((event) => event.type === "lang") && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-sky-50 p-3 text-sm text-sky-900">
                    <Languages className="h-5 w-5 shrink-0" />
                    <span className="font-semibold">Student ne test ke dauran sawalon ki zaban badli:</span>
                    {attempt.events
                      .filter((event) => event.type === "lang")
                      .map((event) => (
                        <Btn key={`lang-${event.seg}-${event.t}`} onClick={() => seekRef.current?.(event.seg, event.t)}>
                          <PlayCircle className="h-4 w-4" /> {["Urdu", "English", "Arabic"][event.index] || "?"} · {fmtClock(event.t)}
                        </Btn>
                      ))}
                    <span className="text-xs">Neeche sawal asal zaban mein hain; student ne wahi sawal (tarjuma) nayi zaban mein dekhe.</span>
                  </div>
                )}
              </>
            )}
          </section>

          <section className={purged ? "hidden" : undefined}>
            <h4 className="mb-2 font-bold text-slate-900">Short sawal (jawab recording mein awaz se)</h4>
            <ol className="space-y-3">
              {attempt.shortQuestions.map((item, index) => {
                const event = eventFor("short", index);
                return (
                  <li key={index} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <p dir="auto" className="font-semibold text-slate-900">
                        {index + 1}. {item.question}
                      </p>
                      {event && !attempt.recordingDeleted && (
                        <button
                          type="button"
                          onClick={() => seekRef.current?.(event.seg, event.t)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                          title="Recording mein is sawal par jayein (pehle recording load karein)"
                        >
                          <PlayCircle className="h-3.5 w-3.5" /> {fmtClock(event.t)}
                        </button>
                      )}
                    </div>
                    {item.expectedAnswer && (
                      <p dir="auto" className="mt-1 text-sm text-emerald-800">
                        <span className="font-semibold">Mutawaqqa jawab:</span> {item.expectedAnswer}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          <section className={purged ? "hidden" : undefined}>
            <h4 className="mb-2 font-bold text-slate-900">MCQs</h4>
            <ol className="space-y-3">
              {attempt.mcqs.map((mcq, index) => {
                const answer = attempt.mcqAnswers[index];
                const correct = answer === mcq.correctIndex;
                return (
                  <li key={index} className="rounded-xl border border-slate-200 p-3">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <p dir="auto" className="font-semibold text-slate-900">
                        {index + 1}. {mcq.question}
                      </p>
                      {answer === null ? (
                        <Badge>Jawab nahi</Badge>
                      ) : correct ? (
                        <Badge tone="green">Sahih</Badge>
                      ) : (
                        <Badge tone="red">Ghalat</Badge>
                      )}
                    </div>
                    <ul className="grid gap-1 sm:grid-cols-2">
                      {mcq.options.map((option, optionIndex) => (
                        <li
                          key={optionIndex}
                          dir="auto"
                          className={`rounded-lg px-2 py-1 text-sm ${
                            optionIndex === mcq.correctIndex
                              ? "bg-emerald-50 font-semibold text-emerald-800"
                              : optionIndex === answer
                                ? "bg-red-50 text-red-700"
                                : "text-slate-600"
                          }`}
                        >
                          {String.fromCharCode(65 + optionIndex)}. {option}
                          {optionIndex === answer ? "  ← student" : ""}
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ol>
          </section>

          {canWrite && attempt.status !== "in_progress" && (
            <section className="rounded-2xl border-2 border-slate-200 p-4">
              <h4 className="mb-3 font-bold text-slate-900">
                Natija {attempt.status === "passed" || attempt.status === "failed" ? "(badal sakte hain)" : ""}
              </h4>
              <div className="mb-3 flex gap-2">
                <Btn kind={result === "passed" ? "success" : "default"} onClick={() => setResult("passed")}>
                  <CheckCircle2 className="h-4 w-4" /> Pass
                </Btn>
                <Btn kind={result === "failed" ? "danger" : "default"} onClick={() => setResult("failed")}>
                  <XCircle className="h-4 w-4" /> Fail
                </Btn>
              </div>
              {result === "failed" && (
                <div className="space-y-3">
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold text-slate-700">Fail ki wajah (optional — student ko nazar aayegi)</span>
                    <textarea
                      className={`${input} min-h-20`}
                      dir="auto"
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      maxLength={1000}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={blockRetake} onChange={(event) => setBlockRetake(event.target.checked)} />
                    Is student ka dobara test band karein (khas soorat)
                  </label>
                </div>
              )}
              {result === "passed" && (
                <label className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-900">
                  <input type="checkbox" className="mt-1" checked={idChecked} onChange={(event) => setIdChecked(event.target.checked)} />
                  Main ne recording mein asal shanakhti card dekha hai — naam (
                  {attempt.student.name}) aur chehra student se milta hai. (Is ke baghair Pass nahi hota.)
                </label>
              )}
              <div className="mt-4">
                <Btn kind="primary" disabled={!result || (result === "passed" && !idChecked)} onClick={() => setConfirming(true)}>
                  Natija declare karein
                </Btn>
              </div>
            </section>
          )}
        </div>
      )}
      {confirming && (
        <ConfirmBox
          text={
            <>
              Natija <b>{result === "passed" ? "PASS" : "FAIL"}</b> declare hoga aur is test ki <b>recording hamesha ke liye delete</b> ho
              jayegi. Jari rakhein?
            </>
          }
          confirmLabel="Declare karein"
          danger={result === "failed"}
          busy={saving}
          onConfirm={decide}
          onCancel={() => setConfirming(false)}
        />
      )}
    </Modal>
  );
}

function PurgeBox({ notify, onDone }: { notify: Notify; onDone: () => void }) {
  const [before, setBefore] = useState("");
  const [preview, setPreview] = useState<{ total: number; pendingReview: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function check() {
    if (!before) return notify("Tareekh chunein", "error");
    setBusy(true);
    try {
      setPreview(await api("/api/admin/ai-test/attempts/purge", { method: "POST", body: { before, dryRun: true } }));
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function purge() {
    setBusy(true);
    let deleted = 0;
    try {
      for (let round = 0; round < 200; round += 1) {
        const data = await api<{ deleted: number; remaining: number }>("/api/admin/ai-test/attempts/purge", {
          method: "POST",
          body: { before },
        });
        deleted += data.deleted;
        if (data.remaining === 0 || data.deleted === 0) break;
      }
      notify(`${deleted} purane tests ki recording aur sawal / jawab delete ho gaye — natije, payments aur certificates mehfooz hain`);
      setPreview(null);
      onDone();
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <div className="mt-8 rounded-2xl border border-red-200 bg-red-50/40 p-4">
      <h4 className="mb-1 flex items-center gap-2 font-bold text-red-800">
        <Trash2 className="h-4 w-4" /> Purana record delete
      </h4>
      <p className="mb-3 text-xs text-slate-600">
        Chuni hui tareekh se <b>pehle</b> ke tests ki sirf <b>recording</b> aur <b>sawal / jawab</b> delete hote hain. Students ka data,
        payments ka record, natije (score samait) aur certificates <b>mehfooz</b> rehte hain. Jari test nahi chhere jate.
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <input
          type="date"
          className={`${input} w-auto`}
          value={before}
          onChange={(event) => {
            setBefore(event.target.value);
            setPreview(null);
          }}
        />
        <Btn onClick={check} loading={busy && !confirming}>
          Check karein
        </Btn>
        {preview && preview.total > 0 && (
          <Btn kind="danger" onClick={() => setConfirming(true)}>
            Recording + sawal / jawab delete karein ({preview.total})
          </Btn>
        )}
      </div>
      {preview && (
        <p className="mt-2 text-sm text-slate-700">
          {preview.total === 0 ? "Is tareekh se pehle delete karne ko kuch nahi" : `${preview.total} tests ki recording / sawal-jawab milay`}
          {preview.pendingReview > 0 && (
            <>
              {" "}
              — un mein <b>{preview.pendingReview}</b> ka review abhi baqi hai (delete ke baad un ka review nahi ho sakega, pehle natija de dein)
            </>
          )}
          .
        </p>
      )}
      {confirming && (
        <ConfirmBox
          text={
            <>
              {before} se pehle ke <b>{preview?.total}</b> tests ki recording aur sawal / jawab hamesha ke liye delete ho jayenge. Students,
              payments, natije aur certificates rahenge. Jari rakhein?
            </>
          }
          confirmLabel="Delete"
          danger
          busy={busy}
          onConfirm={purge}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  );
}

export default function AttemptsTab({
  canWrite,
  notify,
  pendingCount,
  focusId = "",
}: {
  canWrite: boolean;
  notify: Notify;
  // Nav wali ginti (har 20 second) — badle to list chupke se taaza (naya jama test foran nazar aaye).
  pendingCount?: number;
  // Notification se aaya test — review khud khul jaye.
  focusId?: string;
}) {
  const [status, setStatus] = useState<Status>("submitted");
  const [rows, setRows] = useState<AttemptRow[] | null>(null);
  const [pending, setPending] = useState(0);
  const [openId, setOpenId] = useState<string | null>(() => focusId || null);
  // Isi tab par hote hue bell se doosre test ki notification kholi → wo review khule.
  const lastFocus = useRef(focusId);
  useEffect(() => {
    if (focusId && focusId !== lastFocus.current) setOpenId(focusId);
    lastFocus.current = focusId;
  }, [focusId]);

  const load = useCallback(
    async (quiet = false) => {
      if (!quiet) setRows(null);
      try {
        const data = await api<{ attempts: AttemptRow[]; pendingReview: number }>(`/api/admin/ai-test/attempts?status=${status}`);
        setRows(data.attempts);
        setPending(data.pendingReview);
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
  useCountChange(pendingCount, quietReload);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Chips<Status>
          value={status}
          onChange={setStatus}
          options={[
            { value: "submitted", label: "Review baqi", count: pending },
            { value: "passed", label: "Pass" },
            { value: "failed", label: "Fail" },
            { value: "in_progress", label: "Jari" },
            { value: "all", label: "Sab" },
          ]}
        />
        <Btn kind="ghost" onClick={() => load()} title="Refresh">
          <RefreshCw className="h-4 w-4" />
        </Btn>
      </div>

      {!rows && <Spinner />}
      {rows && rows.length === 0 && <Empty>Is list mein koi test nahi.</Empty>}
      {rows && rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
                <th className="py-2 pr-2">Student</th>
                <th className="py-2 pr-2">Technology / Level</th>
                <th className="py-2 pr-2">Status</th>
                <th className="py-2 pr-2">MCQ</th>
                <th className="py-2 pr-2">Recording</th>
                <th className="py-2 pr-2">Jama</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-slate-100">
                  <td className="py-2 pr-2">
                    <div className="font-semibold text-slate-900">{row.student.name}</div>
                    <div className="text-xs text-slate-500">
                      s/o {row.student.fatherName} · {row.student.email}
                    </div>
                  </td>
                  <td className="py-2 pr-2">
                    {row.technologyName}
                    <div className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-slate-500">
                      {levelBadge(row.level)} {languageBadge(row.language)} {row.diplomaTypeName} · #{row.attemptNo}
                    </div>
                  </td>
                  <td className="py-2 pr-2">
                    {statusBadge(row.status, row.incomplete)}
                    {row.certificate && (
                      <div className="mt-0.5 font-mono text-[11px] text-slate-500" dir="ltr">
                        {row.certificate.code}
                        {row.certificate.status === "revoked" ? " (revoked)" : ""}
                      </div>
                    )}
                  </td>
                  <td className="py-2 pr-2 font-semibold">
                    {row.mcqScore ?? "—"} / {row.mcqTotal}
                  </td>
                  <td className="py-2 pr-2 text-xs text-slate-600">
                    {row.recordingDeleted ? "Delete ho chuki" : row._count.chunks > 0 ? fmtBytes(row.recordingBytes) : "—"}
                  </td>
                  <td className="py-2 pr-2 text-xs text-slate-600">{fmtDate(row.submittedAt || row.startedAt)}</td>
                  <td className="py-2 text-right">
                    <Btn onClick={() => setOpenId(row.id)}>
                      <Eye className="h-4 w-4" /> Review
                    </Btn>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {canWrite && <PurgeBox notify={notify} onDone={() => load()} />}

      {openId && (
        <AttemptReview
          attemptId={openId}
          canWrite={canWrite}
          notify={notify}
          onClose={() => setOpenId(null)}
          onDecided={() => {
            setOpenId(null);
            load();
            // Nav / tab ka number foran kam.
            void refreshAdminCounts();
          }}
        />
      )}
    </div>
  );
}
