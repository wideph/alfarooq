"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, CheckCircle2, Loader2, Mic, ShieldAlert } from "lucide-react";
import { usePortalHref } from "@/components/ai-test/portal/PortalProvider";
import { Alert, BankDetails, Card, FraudWarning, PrimaryButton, Title, postJson } from "@/components/ai-test/portal/ui";
import type { StudentAttemptView } from "@/lib/ai-test/attempts";
import type { StudentDashboardData } from "@/lib/ai-test/dashboard";

type Phase = "loading" | "blocked" | "intro" | "warning" | "question" | "confirm" | "finishing" | "done";
type QueueItem = { seq: number; blob: Blob };
type PendingEvent = { seg: number; t: number; type: string; index: number };

const CHUNK_MS = 10_000;
const MIN_ANSWER_SECONDS = 5;
const MIME_CANDIDATES = [
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=vp9,opus",
  "video/webm",
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/mp4",
];

function pickMime() {
  if (typeof MediaRecorder === "undefined") return null;
  return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cameraErrorMessage(error: unknown) {
  const name = (error as { name?: string })?.name || "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "کیمرہ / مائیک کی اجازت نہیں ملی۔ براؤزر کے ایڈریس بار میں تالے (🔒) کے نشان پر دبا کر Camera اور Microphone کو Allow کریں، پھر دوبارہ کوشش کریں۔";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "آپ کے فون / کمپیوٹر میں کیمرہ یا مائیک نہیں ملا۔ کیمرہ اور مائیک والا ڈیوائس استعمال کریں۔";
  }
  if (name === "NotReadableError") {
    return "کیمرہ کسی اور ایپ میں استعمال ہو رہا ہے۔ دوسری ایپس بند کر کے دوبارہ کوشش کریں۔";
  }
  return "کیمرہ آن نہیں ہو سکا۔ Chrome براؤزر میں دوبارہ کوشش کریں۔";
}

export default function TestRunner() {
  const href = usePortalHref();
  const [phase, setPhase] = useState<Phase>("loading");
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [blockedText, setBlockedText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [attempt, setAttempt] = useState<StudentAttemptView | null>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Array<number | null>>([]);
  const [shownAt, setShownAt] = useState(0);
  const [now, setNow] = useState(0);
  const [level, setLevel] = useState(0);
  const [cameraLost, setCameraLost] = useState(false);
  const [upload, setUpload] = useState({ done: 0, pending: 0 });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const mimeRef = useRef("");
  const recStartRef = useRef(0);
  const seqRef = useRef(0);
  const segmentRef = useRef(0);
  const attemptIdRef = useRef("");
  const queueRef = useRef<QueueItem[]>([]);
  const pumpingRef = useRef(false);
  const doneCountRef = useRef(0);
  const eventsRef = useRef<PendingEvent[]>([]);
  const lastEventKeyRef = useRef("");

  const shortCount = attempt?.shortQuestions.length ?? 0;
  const mcqCount = attempt?.mcqs.length ?? 0;
  const totalSteps = shortCount + mcqCount;

  // ── Pehle jaanch: test ki ijazat hai? ──────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const response = await fetch("/api/ai-test/me", { cache: "no-store" });
        const data = (await response.json()) as StudentDashboardData & { error?: string };
        if (!response.ok) throw new Error(data.error || "معلومات لوڈ نہیں ہو سکیں۔");
        setDashboard(data);
        if (data.state.stage !== "ready" && data.state.stage !== "in_progress") {
          setBlockedText(
            data.state.stage === "under_review"
              ? "آپ کا ٹیسٹ جمع ہو چکا ہے، نتیجہ جائزے کے بعد آپ کے اکاؤنٹ میں دکھایا جائے گا۔"
              : "ابھی آپ کے لیے ٹیسٹ دستیاب نہیں۔ اپنے اکاؤنٹ کا صفحہ دیکھیں۔"
          );
          setPhase("blocked");
          return;
        }
        setPhase("intro");
      } catch (err) {
        setBlockedText(err instanceof Error ? err.message : "معلومات لوڈ نہیں ہو سکیں۔");
        setPhase("blocked");
      }
    })();
  }, []);

  // ── Self view (video call jaisi chhoti tasveer) ───────────────────────
  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream, phase]);

  // ── Mic level meter ───────────────────────────────────────────────────
  useEffect(() => {
    if (!stream || stream.getAudioTracks().length === 0) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const context = new AudioCtx();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    context.createMediaStreamSource(stream).connect(analyser);
    const buffer = new Uint8Array(analyser.fftSize);
    const timer = window.setInterval(() => {
      analyser.getByteTimeDomainData(buffer);
      let sum = 0;
      for (const value of buffer) sum += ((value - 128) / 128) ** 2;
      setLevel(Math.min(1, Math.sqrt(sum / buffer.length) * 4));
    }, 150);
    return () => {
      window.clearInterval(timer);
      context.close().catch(() => undefined);
    };
  }, [stream]);

  // ── Timer (short sawal ka waqt) ───────────────────────────────────────
  useEffect(() => {
    if (phase !== "question") return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [phase]);

  // ── Test ke dauran page band karne par tasdeeq ────────────────────────
  useEffect(() => {
    if (!["warning", "question", "confirm", "finishing"].includes(phase)) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [phase]);

  // Camera band (sirf page chhorne par).
  useEffect(() => {
    return () => {
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [stream]);

  // ── Recording upload (ek ek tukda, retry ke saath) ────────────────────
  const refreshUploadState = useCallback(() => {
    setUpload({ done: doneCountRef.current, pending: queueRef.current.length });
  }, []);

  const pump = useCallback(async () => {
    if (pumpingRef.current) return;
    pumpingRef.current = true;
    try {
      while (queueRef.current.length > 0) {
        const item = queueRef.current[0];
        let sent = false;
        for (let tryNo = 0; tryNo < 4 && !sent; tryNo += 1) {
          try {
            const response = await fetch(
              `/api/ai-test/attempt/chunk?attemptId=${encodeURIComponent(attemptIdRef.current)}&seg=${segmentRef.current}&seq=${item.seq}`,
              {
                method: "POST",
                headers: { "Content-Type": (item.blob.type || mimeRef.current || "video/webm").split(";")[0] },
                body: item.blob,
              }
            );
            // 409 / 413 / 400: dobara bhejne ka faida nahi.
            if (response.ok || response.status === 409 || response.status === 413 || response.status === 400) sent = true;
          } catch {
            // network — retry
          }
          if (!sent) await sleep(2000 * (tryNo + 1));
        }
        if (!sent) {
          // Internet wapas aane par phir koshish.
          window.setTimeout(() => void pump(), 15_000);
          break;
        }
        queueRef.current.shift();
        doneCountRef.current += 1;
        refreshUploadState();
      }
    } finally {
      pumpingRef.current = false;
    }
  }, [refreshUploadState]);

  const addEvent = useCallback((type: string, index: number) => {
    if (!recStartRef.current) return;
    const key = `${segmentRef.current}:${type}:${index}`;
    if (lastEventKeyRef.current === key) return;
    lastEventKeyRef.current = key;
    eventsRef.current.push({ seg: segmentRef.current, t: Date.now() - recStartRef.current, type, index });
  }, []);

  const saveProgress = useCallback(async (nextStep: number, nextAnswers: Array<number | null>) => {
    const events = eventsRef.current.splice(0);
    try {
      await postJson("/api/ai-test/attempt/progress", {
        attemptId: attemptIdRef.current,
        step: nextStep,
        mcqAnswers: nextAnswers,
        events,
      });
    } catch {
      eventsRef.current.unshift(...events);
    }
  }, []);

  const startRecording = useCallback(
    (media: MediaStream) => {
      const mime = mimeRef.current;
      const recorder = new MediaRecorder(media, {
        ...(mime ? { mimeType: mime } : {}),
        videoBitsPerSecond: 200_000,
        audioBitsPerSecond: 32_000,
      });
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          queueRef.current.push({ seq: seqRef.current, blob: event.data });
          seqRef.current += 1;
          refreshUploadState();
          void pump();
        }
      };
      recorder.start(CHUNK_MS);
      recorderRef.current = recorder;
      recStartRef.current = Date.now();
    },
    [pump, refreshUploadState]
  );

  // ── Camera on → test shuru (AI sawal) ─────────────────────────────────
  async function begin() {
    setError("");
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setError("یہ صفحہ محفوظ (https) لنک پر کھولیں — کیمرہ صرف https پر چلتا ہے۔");
      return;
    }
    const mime = pickMime();
    if (mime === null) {
      setError("آپ کا براؤزر ویڈیو ریکارڈنگ سپورٹ نہیں کرتا۔ Chrome براؤزر استعمال کریں۔");
      return;
    }
    mimeRef.current = mime;
    setBusy(true);
    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 15, max: 20 } },
        audio: { echoCancellation: true, noiseSuppression: true },
      });
    } catch (err) {
      setBusy(false);
      setError(cameraErrorMessage(err));
      return;
    }
    media.getTracks().forEach((track) => {
      track.onended = () => setCameraLost(true);
    });
    setStream(media);
    setPhase("warning");

    // Camera mil gaya — ab attempt (AI sawal / resume).
    for (let tryNo = 0; tryNo < 2; tryNo += 1) {
      try {
        const result = await postJson<{ attempt: StudentAttemptView; segment: number }>("/api/ai-test/attempt/start");
        attemptIdRef.current = result.attempt.id;
        segmentRef.current = result.segment;
        seqRef.current = 0;
        const total = result.attempt.shortQuestions.length + result.attempt.mcqs.length;
        setAttempt(result.attempt);
        setAnswers(result.attempt.mcqAnswers);
        setStep(Math.min(result.attempt.step, Math.max(0, total - 1)));
        startRecording(media);
        addEvent("warning", 0);
        setBusy(false);
        return;
      } catch (err) {
        if (tryNo === 1) {
          setError(err instanceof Error ? err.message : "ٹیسٹ شروع نہیں ہو سکا۔");
          setBusy(false);
        } else {
          await sleep(1500);
        }
      }
    }
  }

  function acknowledgeWarning() {
    setShownAt(Date.now());
    setNow(Date.now());
    setPhase("question");
  }

  // Har sawal dikhne par recording mein waqt darj.
  useEffect(() => {
    if (phase !== "question" || !attempt) return;
    if (step < shortCount) addEvent("short", step);
    else addEvent("mcq", step - shortCount);
  }, [phase, step, attempt, shortCount, addEvent]);

  function next() {
    const nextStep = step + 1;
    void saveProgress(Math.min(nextStep, totalSteps), answers);
    if (nextStep >= totalSteps) {
      setPhase("confirm");
      return;
    }
    setStep(nextStep);
    setShownAt(Date.now());
    setNow(Date.now());
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function chooseAnswer(mcqIndex: number, option: number) {
    setAnswers((current) => {
      const copy = [...current];
      copy[mcqIndex] = option;
      return copy;
    });
  }

  async function finish() {
    setPhase("finishing");
    setError("");
    addEvent("submit", 0);
    // Recording band → aakhri tukda queue mein.
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      await new Promise<void>((resolve) => {
        recorder.addEventListener("stop", () => resolve(), { once: true });
        recorder.stop();
        window.setTimeout(resolve, 4000);
      });
    }
    let submitted = false;
    for (let tryNo = 0; tryNo < 4 && !submitted; tryNo += 1) {
      try {
        await postJson("/api/ai-test/attempt/submit", {
          attemptId: attemptIdRef.current,
          mcqAnswers: answers,
          events: eventsRef.current.splice(0),
        });
        submitted = true;
      } catch {
        await sleep(2500 * (tryNo + 1));
      }
    }
    if (!submitted) {
      setError("ٹیسٹ جمع نہیں ہو سکا — انٹرنیٹ چیک کر کے دوبارہ دبائیں۔");
      setPhase("confirm");
      return;
    }
    // Baqi recording upload hone tak (zyada se zyada ~3 minute).
    void pump();
    const deadline = Date.now() + 180_000;
    while (queueRef.current.length > 0 && Date.now() < deadline) {
      await sleep(1000);
      if (!pumpingRef.current) void pump();
    }
    stream?.getTracks().forEach((track) => track.stop());
    setPhase("done");
  }

  // ── UI ────────────────────────────────────────────────────────────────
  const recording = ["warning", "question", "confirm", "finishing"].includes(phase) && Boolean(stream);
  const selfView = recording ? (
    <div className="fixed left-3 top-20 z-50 w-28 overflow-hidden rounded-2xl border-2 border-white bg-black shadow-xl sm:w-40">
      <video ref={videoRef} autoPlay muted playsInline className="aspect-[3/4] w-full -scale-x-100 object-cover" />
      <div className="absolute right-1.5 top-1.5 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white" dir="ltr">
        <span className={`h-2 w-2 rounded-full ${attempt ? "animate-pulse bg-red-500" : "bg-slate-400"}`} />
        REC
      </div>
      <div className="absolute inset-x-1.5 bottom-1.5 flex items-center gap-1" dir="ltr">
        <Mic className="h-3 w-3 text-white" />
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/30">
          <div className="h-full bg-emerald-400 transition-all" style={{ width: `${Math.round(level * 100)}%` }} />
        </div>
      </div>
    </div>
  ) : null;

  if (phase === "loading") {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    );
  }

  if (phase === "blocked") {
    return (
      <Card>
        <Alert kind="info">{blockedText}</Alert>
        <Link href={href("/dashboard")} className="mt-4 inline-block font-semibold text-primary-700">
          اپنے اکاؤنٹ پر جائیں
        </Link>
      </Card>
    );
  }

  if (phase === "intro") {
    return (
      <Card>
        <Title>ٹیسٹ شروع کرنے سے پہلے</Title>
        <ul className="ait-nastaliq mb-6 list-disc space-y-1 pr-5 text-base text-slate-800">
          <li>روشن اور پُرسکون جگہ پر بیٹھیں، چہرہ کیمرے کے سامنے رکھیں۔</li>
          <li>اگلا بٹن دبانے پر براؤزر کیمرہ اور مائیک کی اجازت مانگے گا — Allow کریں۔</li>
          <li>پورا ٹیسٹ ویڈیو میں ریکارڈ ہو گا۔ مختصر سوالوں کے جواب بول کر دیں۔</li>
          <li>ٹیسٹ کے دوران یہ صفحہ بند یا ری فریش نہ کریں۔</li>
        </ul>
        {error && (
          <div className="mb-4">
            <Alert>{error}</Alert>
          </div>
        )}
        <PrimaryButton onClick={begin} loading={busy} className="w-full sm:w-auto">
          <Camera className="h-5 w-5" /> کیمرہ آن کریں اور ٹیسٹ شروع کریں
        </PrimaryButton>
      </Card>
    );
  }

  if (phase === "warning") {
    const settings = dashboard?.settings;
    return (
      <>
        {selfView}
        <Card>
          <div className="mb-4 flex items-center gap-2 text-red-700">
            <ShieldAlert className="h-7 w-7" />
            <h1 className="ait-nastaliq text-2xl">ضروری انتباہ</h1>
          </div>
          {settings && (
            <div className="space-y-4">
              <FraudWarning text={settings.testWarning} />
              <p className="text-sm font-semibold text-slate-700">ادائیگی صرف اس اکاؤنٹ میں:</p>
              <BankDetails bank={settings} />
            </div>
          )}
          {error && (
            <div className="mt-4 space-y-3">
              <Alert>{error}</Alert>
              <PrimaryButton
                onClick={() => {
                  stream?.getTracks().forEach((track) => track.stop());
                  setStream(null);
                  setPhase("intro");
                }}
              >
                دوبارہ کوشش کریں
              </PrimaryButton>
            </div>
          )}
          {!error && (
            <div className="mt-6">
              {attempt ? (
                <PrimaryButton onClick={acknowledgeWarning} className="w-full sm:w-auto">
                  میں نے پڑھ لیا ہے — سوالات شروع کریں
                </PrimaryButton>
              ) : (
                <div className="flex items-center gap-2 text-slate-600">
                  <Loader2 className="h-5 w-5 animate-spin" /> آپ کی ٹیکنالوجی کے مطابق سوالات تیار ہو رہے ہیں…
                </div>
              )}
            </div>
          )}
        </Card>
      </>
    );
  }

  if ((phase === "question" || phase === "confirm") && attempt) {
    const isShort = step < shortCount;
    const elapsed = Math.max(0, Math.floor((now - shownAt) / 1000));
    const progress = phase === "confirm" ? 100 : Math.round((step / totalSteps) * 100);

    return (
      <>
        {selfView}
        <div className="mb-4">
          <div className="mb-1 flex justify-between text-xs text-slate-500">
            <span>
              {phase === "confirm" ? "آخری مرحلہ" : `سوال ${step + 1} / ${totalSteps}`}
              {attempt.levelName ? ` · ${attempt.levelName}` : ""}
            </span>
            <span>{isShort && phase === "question" ? "مختصر سوال — بول کر جواب دیں" : "کثیر الانتخابی سوال"}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full bg-primary-600 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
        {cameraLost && (
          <div className="mb-4">
            <Alert>کیمرہ یا مائیک بند ہو گیا ہے — ریکارڈنگ متاثر ہو سکتی ہے۔ صفحہ بند نہ کریں۔</Alert>
          </div>
        )}

        {phase === "question" && isShort && (
          <Card>
            <p className="mb-2 text-sm font-semibold text-primary-700">سوال {step + 1}</p>
            <p dir="auto" className="mb-6 text-xl font-semibold leading-9 text-slate-900 sm:text-2xl">
              {attempt.shortQuestions[step]?.question}
            </p>
            <Alert kind="info">
              <span className="flex items-center gap-2">
                <Mic className="h-4 w-4 shrink-0" /> اس سوال کا جواب کیمرے کی طرف دیکھ کر بول کر دیں، پھر &quot;اگلا سوال&quot; دبائیں۔
              </span>
            </Alert>
            <div className="mt-6 flex items-center justify-between gap-3">
              <span className="text-sm text-slate-500" dir="ltr">
                {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
              </span>
              <PrimaryButton onClick={next} disabled={elapsed < MIN_ANSWER_SECONDS}>
                {elapsed < MIN_ANSWER_SECONDS ? `جواب دیں… (${MIN_ANSWER_SECONDS - elapsed})` : "اگلا سوال"}
              </PrimaryButton>
            </div>
          </Card>
        )}

        {phase === "question" && !isShort && (
          <Card>
            {(() => {
              const mcqIndex = step - shortCount;
              const mcq = attempt.mcqs[mcqIndex];
              return (
                <>
                  <p className="mb-2 text-sm font-semibold text-primary-700">MCQ {mcqIndex + 1}</p>
                  <p dir="auto" className="mb-5 text-xl font-semibold leading-9 text-slate-900">
                    {mcq?.question}
                  </p>
                  <div className="space-y-3">
                    {mcq?.options.map((option, optionIndex) => {
                      const selected = answers[mcqIndex] === optionIndex;
                      return (
                        <button
                          key={optionIndex}
                          type="button"
                          onClick={() => chooseAnswer(mcqIndex, optionIndex)}
                          className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-right transition ${
                            selected ? "border-primary-600 bg-primary-50" : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <span
                            className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold ${
                              selected ? "bg-primary-600 text-white" : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {String.fromCharCode(65 + optionIndex)}
                          </span>
                          <span dir="auto" className="flex-1 text-base text-slate-900">
                            {option}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-6 flex justify-end">
                    <PrimaryButton onClick={next} disabled={answers[mcqIndex] === null || answers[mcqIndex] === undefined}>
                      {step + 1 >= totalSteps ? "آگے" : "اگلا سوال"}
                    </PrimaryButton>
                  </div>
                </>
              );
            })()}
          </Card>
        )}

        {phase === "confirm" && (
          <Card>
            <Title>ٹیسٹ جمع کریں</Title>
            <p className="ait-nastaliq mb-5 text-base text-slate-700">
              آپ نے تمام سوالات مکمل کر لیے ہیں۔ جمع کرنے کے بعد جوابات تبدیل نہیں ہو سکیں گے۔
            </p>
            {error && (
              <div className="mb-4">
                <Alert>{error}</Alert>
              </div>
            )}
            <div className="flex flex-col gap-3 sm:flex-row">
              <PrimaryButton onClick={finish}>ٹیسٹ جمع کریں</PrimaryButton>
              <button
                type="button"
                onClick={() => {
                  setStep(totalSteps - 1);
                  setPhase("question");
                }}
                className="rounded-2xl border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50"
              >
                آخری سوال پر واپس جائیں
              </button>
            </div>
          </Card>
        )}
      </>
    );
  }

  if (phase === "finishing") {
    const total = upload.done + upload.pending;
    return (
      <>
        {selfView}
        <Card className="text-center">
          <Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-primary-600" />
          <p className="ait-nastaliq text-lg text-slate-800">ٹیسٹ جمع ہو رہا ہے اور ریکارڈنگ اپ لوڈ ہو رہی ہے…</p>
          {total > 0 && (
            <p className="mt-2 text-sm text-slate-500" dir="ltr">
              {upload.done} / {total}
            </p>
          )}
          <p className="mt-3 text-sm font-semibold text-red-600">براہ کرم یہ صفحہ بند نہ کریں۔</p>
        </Card>
      </>
    );
  }

  return (
    <Card className="text-center">
      <CheckCircle2 className="mx-auto mb-4 h-14 w-14 text-emerald-600" />
      <h1 className="ait-nastaliq text-2xl text-slate-900">آپ کا ٹیسٹ جمع ہو گیا ہے</h1>
      <p className="ait-nastaliq mt-2 text-base text-slate-700">نتیجہ جائزے کے بعد آپ کے اکاؤنٹ میں دکھایا جائے گا۔</p>
      {upload.pending > 0 && (
        <p className="mt-3 text-sm text-amber-700">ریکارڈنگ کے کچھ حصے اپ لوڈ نہیں ہو سکے۔</p>
      )}
      <Link
        href={href("/dashboard")}
        className="mt-6 inline-flex min-h-12 items-center justify-center rounded-2xl bg-primary-600 px-6 py-3 font-semibold text-white hover:bg-primary-700"
      >
        اپنے اکاؤنٹ پر جائیں
      </Link>
    </Card>
  );
}
