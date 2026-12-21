"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, CheckCircle2, IdCard, Languages, Loader2, Mic, ShieldAlert } from "lucide-react";
import { usePortalHref, useT } from "@/components/ai-test/portal/PortalProvider";
import {
  Alert,
  BankDetails,
  Card,
  FraudWarning,
  PageShell,
  PrimaryButton,
  SecondaryButton,
  Spinner,
  Title,
  postJson,
} from "@/components/ai-test/portal/ui";
import { LOCALES, LOCALE_INFO, type Dict, type Locale } from "@/lib/ai-test/i18n";
import type { StudentAttemptView } from "@/lib/ai-test/attempts";
import type { StudentDashboardData } from "@/lib/ai-test/dashboard";

type Phase = "loading" | "blocked" | "intro" | "warning" | "idcheck" | "question" | "confirm" | "finishing" | "done";

// Shanakhti card kam az kam itne second camera ke samne (recording mein saaf nazar aaye).
const ID_SECONDS = 10;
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

function cameraErrorMessage(error: unknown, t: Dict) {
  const name = (error as { name?: string })?.name || "";
  if (name === "NotAllowedError" || name === "SecurityError") return t.test.cameraDenied;
  if (name === "NotFoundError" || name === "OverconstrainedError") return t.test.cameraMissing;
  if (name === "NotReadableError") return t.test.cameraBusy;
  return t.test.cameraFailed;
}

export default function TestRunner() {
  const href = usePortalHref();
  const t = useT();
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
  const [declared, setDeclared] = useState(false);
  const [idLeft, setIdLeft] = useState(ID_SECONDS);
  // Sawalon ki zaban badal rahi hai (us zaban ka code) / masla.
  const [switchingLang, setSwitchingLang] = useState<Locale | null>(null);
  const [langError, setLangError] = useState("");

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
        if (!response.ok) throw new Error(data.error || t.common.loadError);
        setDashboard(data);
        if (data.state.stage !== "ready" && data.state.stage !== "in_progress") {
          setBlockedText(data.state.stage === "under_review" ? t.test.alreadySubmitted : t.test.notAvailable);
          setPhase("blocked");
          return;
        }
        setPhase("intro");
      } catch (err) {
        setBlockedText(err instanceof Error ? err.message : t.common.loadError);
        setPhase("blocked");
      }
    })();
    // Sirf pehli dafa (zaban test ke dauran nahi badalti).
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // ── Camera on → test shuru (sawal tayyar) ───────────────────────────────
  async function begin() {
    setError("");
    if (!declared) {
      setError(t.test.declarationRequired);
      return;
    }
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setError(t.test.needHttps);
      return;
    }
    const mime = pickMime();
    if (mime === null) {
      setError(t.test.noRecorder);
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
      setError(cameraErrorMessage(err, t));
      return;
    }
    media.getTracks().forEach((track) => {
      track.onended = () => setCameraLost(true);
    });
    setStream(media);
    setPhase("warning");

    // Camera mil gaya — ab attempt (naye sawal / resume).
    for (let tryNo = 0; tryNo < 2; tryNo += 1) {
      try {
        const result = await postJson<{ attempt: StudentAttemptView; segment: number }>(
          "/api/ai-test/attempt/start",
          undefined,
          t.test.startFailed
        );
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
          setError(err instanceof Error ? err.message : t.test.startFailed);
          setBusy(false);
        } else {
          await sleep(1500);
        }
      }
    }
  }

  // Notice ke baad: shanakhti card camera par (har recording ke shuru mein — dobara
  // judne par bhi, taa ke beech mein koi aur na baith sake). Phir sawal.
  function acknowledgeWarning() {
    setIdLeft(ID_SECONDS);
    setPhase("idcheck");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function confirmIdShown() {
    if (idLeft > 0) return;
    setShownAt(Date.now());
    setNow(Date.now());
    setPhase("question");
  }

  // Card dikhane ka waqt recording mein darj (admin seedha us lamhe par jata hai) + ginti.
  useEffect(() => {
    if (phase !== "idcheck") return;
    addEvent("id", 0);
    const timer = window.setInterval(() => setIdLeft((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [phase, addEvent]);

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

  // Test ke dauran sawalon ki zaban badalna — qadam / jawab wahi rehte hain, sirf sawal nayi zaban mein.
  async function switchLanguage(language: Locale) {
    if (!attempt || language === attempt.language || switchingLang) return;
    setSwitchingLang(language);
    setLangError("");
    try {
      const result = await postJson<{ attempt: StudentAttemptView }>(
        "/api/ai-test/attempt/language",
        { attemptId: attemptIdRef.current, language },
        t.test.languageFailed
      );
      setAttempt((current) =>
        current
          ? { ...current, language: result.attempt.language, shortQuestions: result.attempt.shortQuestions, mcqs: result.attempt.mcqs }
          : result.attempt
      );
      // Admin review: recording mein yahan zaban badli (agli progress save ke saath jata hai).
      addEvent("lang", LOCALES.indexOf(language));
    } catch (err) {
      setLangError(err instanceof Error ? err.message : t.test.languageFailed);
    } finally {
      setSwitchingLang(null);
    }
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
        await postJson(
          "/api/ai-test/attempt/submit",
          {
            attemptId: attemptIdRef.current,
            mcqAnswers: answers,
            events: eventsRef.current.splice(0),
          },
          t.test.submitFailed
        );
        submitted = true;
      } catch {
        await sleep(2500 * (tryNo + 1));
      }
    }
    if (!submitted) {
      setError(t.test.submitFailed);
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
  const recording = ["warning", "idcheck", "question", "confirm", "finishing"].includes(phase) && Boolean(stream);
  // Card dikhate waqt bari tasveer neeche hai — chhoti nahi.
  // Mobile: test ke dauran screen khud band na ho (band hui to camera / recording ruk jati hai).
  useEffect(() => {
    if (!recording) return;
    type Sentinel = { release: () => Promise<void> };
    const wake = (navigator as Navigator & { wakeLock?: { request: (type: "screen") => Promise<Sentinel> } }).wakeLock;
    if (!wake) return;
    let sentinel: Sentinel | null = null;
    let cancelled = false;
    const acquire = () => {
      wake
        .request("screen")
        .then((lock) => {
          if (cancelled) void lock.release().catch(() => undefined);
          else sentinel = lock;
        })
        .catch(() => undefined);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") acquire();
    };
    acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void (sentinel as Sentinel | null)?.release().catch(() => undefined);
    };
  }, [recording]);

  // Apni tasveer: mobile par upar chipki hui patti (sawal nahi dhakti), bari screen par kone mein tairti hui.
  const selfView = recording && phase !== "idcheck" ? (
    <div className="z-40 mb-4 flex items-center gap-3 rounded-2xl bg-[#0B1F3A] p-2 text-white shadow-lg max-sm:sticky max-sm:top-[4.75rem] sm:fixed sm:start-3 sm:top-20 sm:z-50 sm:mb-0 sm:block sm:w-40 sm:overflow-hidden sm:border-2 sm:border-white sm:bg-black sm:p-0 sm:shadow-xl">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="h-16 w-12 shrink-0 -scale-x-100 rounded-xl object-cover sm:aspect-[3/4] sm:h-auto sm:w-full sm:rounded-none"
      />
      <div
        className="flex shrink-0 items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white sm:absolute sm:right-1.5 sm:top-1.5"
        dir="ltr"
      >
        <span className={`h-2 w-2 rounded-full ${attempt ? "animate-pulse bg-red-500" : "bg-slate-400"}`} />
        {t.test.rec}
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:absolute sm:inset-x-1.5 sm:bottom-1.5 sm:gap-1" dir="ltr">
        <Mic className="h-4 w-4 shrink-0 text-white sm:h-3 sm:w-3" />
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/30 sm:h-1.5">
          <div className="h-full bg-emerald-400 transition-all" style={{ width: `${Math.round(level * 100)}%` }} />
        </div>
      </div>
    </div>
  ) : null;

  if (phase === "loading") return <Spinner />;

  if (phase === "blocked") {
    return (
      <PageShell>
        <Card>
          <Alert kind="info">{blockedText}</Alert>
          <Link href={href("/dashboard")} className="kq-link mt-4 inline-block">
            {t.test.goAccount}
          </Link>
        </Card>
      </PageShell>
    );
  }

  if (phase === "intro") {
    return (
      <PageShell>
        <Card>
          <Title>{t.test.introTitle}</Title>
          <ul className="mb-6 space-y-3">
            {t.test.intro.map((line, index) => (
              <li key={line} className="flex gap-3 rounded-2xl bg-[#F8F5EC] p-3.5">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#0B1F3A] text-xs font-bold text-white">
                  {index + 1}
                </span>
                <span className="text-[0.95rem] leading-7 text-slate-800">{line}</span>
              </li>
            ))}
          </ul>
          <label className="mb-5 flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50/60 p-4 text-sm font-semibold text-slate-800">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 accent-teal-700"
              checked={declared}
              onChange={(event) => setDeclared(event.target.checked)}
            />
            {t.test.declaration}
          </label>
          {error && (
            <div className="mb-4">
              <Alert>{error}</Alert>
            </div>
          )}
          <PrimaryButton onClick={begin} loading={busy} className="w-full sm:w-auto">
            <Camera className="h-5 w-5" /> {t.test.start}
          </PrimaryButton>
        </Card>
      </PageShell>
    );
  }

  if (phase === "warning") {
    const settings = dashboard?.settings;
    return (
      <PageShell>
        {selfView}
        <Card>
          <div className="mb-5 flex items-center gap-3 text-red-700">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-red-50">
              <ShieldAlert className="h-6 w-6" />
            </span>
            <h1 className="kq-display text-2xl">{t.test.noticeTitle}</h1>
          </div>
          {settings && (
            <div className="space-y-4">
              <FraudWarning text={settings.testWarning} />
              <p className="text-sm font-semibold text-slate-700">{t.test.payOnlyHere}</p>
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
                {t.common.retry}
              </PrimaryButton>
            </div>
          )}
          {!error && (
            <div className="mt-6">
              {attempt ? (
                <PrimaryButton onClick={acknowledgeWarning} className="w-full sm:w-auto">
                  {t.test.acknowledge}
                </PrimaryButton>
              ) : (
                <div className="flex items-center gap-2 text-slate-600">
                  <Loader2 className="h-5 w-5 animate-spin text-teal-700" /> {t.test.preparing}
                </div>
              )}
            </div>
          )}
        </Card>
      </PageShell>
    );
  }

  if (phase === "idcheck") {
    return (
      <PageShell>
        <Card>
          <div className="mb-4 flex items-center gap-3 text-[#0B1F3A]">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-teal-50 text-teal-700">
              <IdCard className="h-6 w-6" />
            </span>
            <h1 className="kq-display text-2xl">{t.test.idTitle}</h1>
          </div>
          <p className="kq-prose text-slate-700">{t.test.idBody}</p>
          <div className="mt-5 grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-start">
            <div className="relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl border-4 border-[#0B1F3A] bg-black shadow-xl">
              <video ref={videoRef} autoPlay muted playsInline className="aspect-[4/3] w-full -scale-x-100 object-cover" />
              {/* Card rakhne ki jagah ka khaka */}
              <div className="pointer-events-none absolute bottom-4 end-4 h-[34%] w-[46%] rounded-xl border-2 border-dashed border-white/90 bg-white/10" aria-hidden />
              <div
                className="absolute start-3 top-3 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-xs font-bold text-white"
                dir="ltr"
              >
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                {t.test.rec}
              </div>
            </div>
            <div>
              <ul className="space-y-2.5">
                {t.test.idPoints.map((point) => (
                  <li key={point} className="flex gap-2.5 text-[0.95rem] leading-7 text-slate-800">
                    <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-teal-600" />
                    {point}
                  </li>
                ))}
              </ul>
              <p className="mt-4 rounded-2xl bg-[#F8F5EC] p-3.5 text-sm leading-7 text-slate-600">{t.test.idDocs}</p>
            </div>
          </div>
          <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <PrimaryButton onClick={confirmIdShown} disabled={idLeft > 0} className="w-full sm:w-auto">
              <IdCard className="h-5 w-5" /> {t.test.idDone}
            </PrimaryButton>
            {idLeft > 0 && (
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800" aria-live="polite">
                <Loader2 className="h-4 w-4 animate-spin" /> {t.test.idWait(idLeft)}
              </span>
            )}
          </div>
        </Card>
      </PageShell>
    );
  }

  if ((phase === "question" || phase === "confirm") && attempt) {
    const isShort = step < shortCount;
    const elapsed = Math.max(0, Math.floor((now - shownAt) / 1000));
    const progress = phase === "confirm" ? 100 : Math.round((step / totalSteps) * 100);
    const levelName = dashboard?.student.levelName || attempt.levelName;

    return (
      <PageShell>
        {selfView}
        <div className="kq-shadow mb-5 rounded-2xl border border-[#E4DDCC] bg-white p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-800">
              {phase === "confirm" ? t.test.finalStep : t.test.questionOf(step + 1, totalSteps)}
              {levelName ? <span className="font-normal text-slate-500"> · {levelName}</span> : null}
            </span>
            <span className="rounded-full bg-[#F2EDE1] px-2.5 py-0.5 font-semibold text-slate-600">
              {isShort && phase === "question" ? t.test.shortKind : t.test.mcqKind}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#F2EDE1]">
            <div className="h-full rounded-full bg-gradient-to-r from-teal-500 to-[#0B1F3A] transition-all rtl:bg-gradient-to-l" style={{ width: `${progress}%` }} />
          </div>
          {/* Sawalon ki zaban — test ke dauran bhi badal sakte hain (qadam / jawab wahi rehte hain). */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs" role="group" aria-label={t.test.questionLanguage}>
            <Languages className="h-4 w-4 text-slate-500" aria-hidden />
            <span className="me-1 text-slate-500">{t.test.questionLanguage}</span>
            {LOCALES.map((code) => {
              const active = attempt.language === code;
              return (
                <button
                  key={code}
                  type="button"
                  lang={code}
                  aria-pressed={active}
                  disabled={Boolean(switchingLang)}
                  onClick={() => void switchLanguage(code)}
                  className={`inline-flex min-h-8 items-center gap-1 rounded-full px-3 py-1 font-semibold transition disabled:opacity-60 ${
                    active ? "bg-[#0B1F3A] text-white" : "bg-[#F2EDE1] text-slate-700 hover:bg-[#E9E1CC]"
                  }`}
                >
                  {switchingLang === code && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {LOCALE_INFO[code].label}
                </button>
              );
            })}
            {switchingLang && <span className="text-slate-500">{t.test.switchingLanguage}</span>}
          </div>
          {langError && <p className="mt-2 text-xs font-semibold text-red-700">{langError}</p>}
        </div>
        {cameraLost && (
          <div className="mb-4">
            <Alert>{t.test.cameraLost}</Alert>
          </div>
        )}

        {phase === "question" && isShort && (
          <Card>
            <p className="mb-3 text-sm font-bold text-teal-700">{t.test.shortLabel(step + 1)}</p>
            <p dir="auto" className="mb-6 text-start text-xl font-semibold leading-9 text-slate-900 sm:text-2xl sm:leading-[2.75rem]">
              {attempt.shortQuestions[step]?.question}
            </p>
            <Alert kind="info">
              <span className="flex items-center gap-2">
                <Mic className="h-4 w-4 shrink-0" /> {t.test.speakHint}
              </span>
            </Alert>
            <div className="mt-6 flex items-center justify-between gap-3">
              <span className="font-mono text-sm text-slate-500" dir="ltr">
                {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
              </span>
              <PrimaryButton onClick={next} disabled={elapsed < MIN_ANSWER_SECONDS}>
                {elapsed < MIN_ANSWER_SECONDS ? t.test.answerWait(MIN_ANSWER_SECONDS - elapsed) : t.test.nextQuestion}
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
                  <p className="mb-3 text-sm font-bold text-teal-700">{t.test.mcqLabel(mcqIndex + 1)}</p>
                  <p dir="auto" className="mb-5 text-start text-xl font-semibold leading-9 text-slate-900">
                    {mcq?.question}
                  </p>
                  <div className="space-y-3" role="radiogroup">
                    {mcq?.options.map((option, optionIndex) => {
                      const selected = answers[mcqIndex] === optionIndex;
                      return (
                        <button
                          key={optionIndex}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => chooseAnswer(mcqIndex, optionIndex)}
                          className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-start transition ${
                            selected
                              ? "border-teal-600 bg-teal-50 shadow-[0_10px_24px_-14px_rgba(15,118,110,.6)]"
                              : "border-[#E4DDCC] bg-white hover:border-[#D8D0BC] hover:bg-[#F8F5EC]"
                          }`}
                        >
                          <span
                            className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl text-sm font-bold ${
                              selected ? "bg-teal-700 text-white" : "bg-[#F2EDE1] text-slate-600"
                            }`}
                          >
                            {String.fromCharCode(65 + optionIndex)}
                          </span>
                          <span dir="auto" className="flex-1 text-start text-base text-slate-900">
                            {option}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-6 flex justify-end">
                    <PrimaryButton onClick={next} disabled={answers[mcqIndex] === null || answers[mcqIndex] === undefined}>
                      {step + 1 >= totalSteps ? t.test.nextFinal : t.test.nextQuestion}
                    </PrimaryButton>
                  </div>
                </>
              );
            })()}
          </Card>
        )}

        {phase === "confirm" && (
          <Card>
            <Title sub={t.test.confirmBody}>{t.test.confirmTitle}</Title>
            {error && (
              <div className="mb-4">
                <Alert>{error}</Alert>
              </div>
            )}
            <div className="flex flex-col gap-3 sm:flex-row">
              <PrimaryButton onClick={finish}>{t.test.submit}</PrimaryButton>
              <SecondaryButton
                onClick={() => {
                  setStep(totalSteps - 1);
                  setPhase("question");
                }}
              >
                {t.test.backToLast}
              </SecondaryButton>
            </div>
          </Card>
        )}
      </PageShell>
    );
  }

  if (phase === "finishing") {
    const total = upload.done + upload.pending;
    return (
      <PageShell>
        {selfView}
        <Card className="text-center">
          <Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-teal-700" />
          <p className="text-lg text-slate-800">{t.test.finishing}</p>
          {total > 0 && (
            <p className="mt-2 font-mono text-sm text-slate-500" dir="ltr">
              {upload.done} / {total}
            </p>
          )}
          <p className="mt-3 text-sm font-semibold text-red-600">{t.test.dontClose}</p>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <Card className="text-center">
        <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-emerald-50">
          <CheckCircle2 className="h-9 w-9 text-emerald-600" />
        </span>
        <h1 className="kq-display text-2xl text-slate-900">{t.test.doneTitle}</h1>
        <p className="mt-2 text-base text-slate-700">{t.test.doneBody}</p>
        {upload.pending > 0 && <p className="mt-3 text-sm text-amber-700">{t.test.uploadIncomplete}</p>}
        <Link
          href={href("/dashboard")}
          className="kq-btn-brand mt-6 inline-flex min-h-12 items-center justify-center rounded-full px-7 py-3 font-semibold text-white"
        >
          {t.test.goAccount}
        </Link>
      </Card>
    </PageShell>
  );
}
