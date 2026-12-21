"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, Check, CheckCircle2, Clock, IdCard, Loader2, PlayCircle, PlusCircle, Upload, XCircle } from "lucide-react";
import CertificateCard from "@/components/ai-test/certificate/CertificateCard";
import LevelPicker, { TestLanguagePicker } from "@/components/ai-test/portal/LevelPicker";
import TradeFinder from "@/components/ai-test/portal/TradeFinder";
import { Rosette } from "@/components/ai-test/portal/guilloche";
import { useLocale, usePortalHref, useT } from "@/components/ai-test/portal/PortalProvider";
import {
  Alert,
  BankDetails,
  Card,
  Field,
  FraudWarning,
  PageShell,
  PrimaryButton,
  Spinner,
  Title,
  inputClass,
  postJson,
} from "@/components/ai-test/portal/ui";
import type { StudentDashboardData } from "@/lib/ai-test/dashboard";
import { LOCALE_INFO, formatAmount, type Locale } from "@/lib/ai-test/i18n";
import type { DashboardStage } from "@/lib/ai-test/state";

const MB = 1024 * 1024;

// Badi tasveer ko 1600px / JPEG tak chhota (Vercel ki 4.5 MB request limit).
async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= 1.2 * MB) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

// Timeline: Registered → Fee → Approval → Assessment → Result → Certificate.
function timelineIndex(stage: DashboardStage): { current: number; failed: boolean } {
  switch (stage) {
    case "payment":
    case "payment_pending":
      return { current: 1, failed: false };
    case "waiting_allow":
      return { current: 2, failed: false };
    case "ready":
    case "in_progress":
      return { current: 3, failed: false };
    case "under_review":
      return { current: 4, failed: false };
    case "passed":
      return { current: 6, failed: false };
    case "blocked":
      return { current: 4, failed: true };
    default:
      return { current: 1, failed: false };
  }
}

function Timeline({ stage }: { stage: DashboardStage }) {
  const t = useT();
  const { current, failed } = timelineIndex(stage);
  return (
    <ol className="grid grid-cols-6">
      {t.dashboard.timeline.map((label, index) => {
        const done = index < current;
        const active = index === current;
        const failedHere = failed && active;
        return (
          <li key={label} className="relative flex flex-col items-center gap-2 px-0.5 text-center">
            {/* Pichle qadam se is qadam tak lakeer. */}
            {index > 0 && <span className={`absolute end-1/2 top-4 h-0.5 w-full ${index <= current ? "bg-teal-600" : "bg-slate-200"}`} aria-hidden />}
            <span
              className={`kq-num relative z-10 grid h-8 w-8 place-items-center rounded-full text-xs font-bold ${
                failedHere
                  ? "bg-red-100 text-red-700 ring-2 ring-red-300"
                  : done
                    ? "bg-teal-600 text-white"
                    : active
                      ? "bg-white text-teal-800 shadow-[0_0_0_4px_rgba(13,148,136,.15)] ring-2 ring-teal-600"
                      : "bg-[#F2EDE1] text-slate-400"
              }`}
            >
              {failedHere ? <XCircle className="h-4 w-4" /> : done ? <Check className="h-4 w-4" /> : index + 1}
            </span>
            <span className={`text-[0.7rem] leading-4 sm:text-xs ${active ? "font-bold text-slate-900" : done ? "text-slate-700" : "text-slate-400"}`}>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function PaymentSection({ data, onDone }: { data: StudentDashboardData; onDone: () => void }) {
  const t = useT();
  const { settings, state, latestPayment, student } = data;
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<{ code: string; discountAmount: number; amountDue: number } | null>(null);
  const [checking, setChecking] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const amountDue = applied ? applied.amountDue : settings.feeAmount;
  const fullDiscount = Boolean(applied) && amountDue === 0;

  async function applyCode() {
    setError("");
    if (!code.trim()) return setError(t.dashboard.codeEmpty);
    setChecking(true);
    try {
      const result = await postJson<{ code: string; discountAmount: number; amountDue: number }>(
        "/api/ai-test/discount",
        { code },
        t.err.codeInvalid
      );
      setApplied(result);
    } catch (err) {
      setApplied(null);
      setError(err instanceof Error ? err.message : t.err.codeInvalid);
    } finally {
      setChecking(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!fullDiscount && !file) return setError(t.dashboard.slipMissing);
    setSubmitting(true);
    try {
      const form = new FormData();
      if (applied) form.set("code", applied.code);
      if (!fullDiscount && file) {
        const ready = await shrinkImage(file);
        if (ready.size > 4 * MB) throw new Error(t.dashboard.slipTooBig);
        form.set("slip", ready);
      }
      const response = await fetch("/api/ai-test/payment", { method: "POST", body: form });
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(result.error || t.dashboard.slipFailed);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.dashboard.slipFailed);
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <Title>{t.dashboard.payTitle}</Title>
      {state.isRetake && student.resultStatus === "failed" && (
        <div className="mb-4">
          <Alert kind="warning">{t.dashboard.attemptsUsed}</Alert>
        </div>
      )}
      {state.lastPaymentRejected && latestPayment && (
        <div className="mb-4">
          <Alert>
            {t.dashboard.slipRejected}
            {latestPayment.adminNote && (
              <>
                {" "}
                {t.common.reason} <b dir="auto">{latestPayment.adminNote}</b>
              </>
            )}{" "}
            {t.dashboard.uploadAgain}
          </Alert>
        </div>
      )}

      <div className="space-y-4">
        <FraudWarning text={settings.paymentWarning} />
        <p className="text-sm font-semibold text-slate-700">{t.dashboard.payOnly}</p>
        <BankDetails bank={settings} />
        <p className="kq-prose text-lg text-slate-900">{t.dashboard.feeText(formatAmount(settings.feeAmount))}</p>
        <Alert kind="info">{t.dashboard.waitText(settings.waitHours)}</Alert>
      </div>

      <form onSubmit={submit} className="mt-6 space-y-5 border-t border-[#EEE8DA] pt-6">
        <Field label={t.dashboard.discountLabel}>
          <div className="flex gap-2">
            <input
              className={inputClass}
              dir="ltr"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setApplied(null);
              }}
              placeholder="CODE"
              maxLength={40}
            />
            <button
              type="button"
              onClick={applyCode}
              disabled={checking}
              className="min-h-12 shrink-0 rounded-2xl border border-teal-300 bg-teal-50 px-5 text-sm font-semibold text-teal-800 transition hover:bg-teal-100 disabled:opacity-60"
            >
              {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : t.dashboard.apply}
            </button>
          </div>
        </Field>
        {applied && (
          <Alert kind="success">
            <b>{t.dashboard.discountApplied(formatAmount(applied.discountAmount))}</b> —{" "}
            {fullDiscount ? <b>{t.dashboard.fullWaived}</b> : t.dashboard.remaining(formatAmount(applied.amountDue))}
          </Alert>
        )}

        {!fullDiscount && (
          <Field label={t.dashboard.slipLabel(formatAmount(amountDue))}>
            <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center transition hover:border-teal-500 hover:bg-teal-50/40 ${file ? "border-teal-500 bg-teal-50/50" : "border-[#D8D0BC] bg-[#F8F5EC]"}`}>
              <Upload className="h-7 w-7 text-slate-500" />
              <span className="max-w-full break-all text-sm font-semibold text-slate-700">{file ? file.name : t.dashboard.slipPick}</span>
              <input
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </Field>
        )}

        {error && <Alert>{error}</Alert>}
        <PrimaryButton type="submit" loading={submitting} className="w-full sm:w-auto">
          {fullDiscount ? t.dashboard.submitWithCode : t.dashboard.submitSlip}
        </PrimaryButton>
      </form>
    </Card>
  );
}

// Agla imtihan chunna / badalna: technology (kisi bhi program ki — talash se), level aur test ki zaban.
// Test se pehle = sirf chunao; pass ke baad (ya moqe khatam) = naya test, nayi fees (server faisla karta hai).
function ExamChooser({
  data,
  onDone,
  onCancel,
  withTrade = true,
}: {
  data: StudentDashboardData;
  onDone: () => Promise<void>;
  onCancel?: () => void;
  withTrade?: boolean;
}) {
  const t = useT();
  const href = usePortalHref();
  const [level, setLevel] = useState<number | null>(data.student.level);
  const [language, setLanguage] = useState<Locale | null>(data.student.testLanguage);
  const [trade, setTrade] = useState<{ id: string; name: string; program: string } | null>(
    data.exam.technologyId
      ? { id: data.exam.technologyId, name: data.student.technologyName, program: data.student.diplomaTypeName }
      : null
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (withTrade && !trade) return setError(t.err.technology);
    if (!level) return setError(t.err.level);
    if (!language) return setError(t.err.language);
    setSaving(true);
    setError("");
    try {
      await postJson(
        "/api/ai-test/me/exam",
        { level, testLanguage: language, ...(withTrade && trade ? { technologyId: trade.id } : {}) },
        t.dashboard.saveFailed
      );
      await onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.dashboard.saveFailed);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 text-start">
      {withTrade && (
        <div className="relative z-20">
          <span className="mb-2 block text-sm font-semibold text-slate-800">{t.dashboard.tradePick}</span>
          <TradeFinder total={0} tone="light" onPick={setTrade} />
          {trade && (
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <span>
                <span className="font-bold text-slate-900" dir="auto">
                  {trade.name}
                </span>
                <span className="block text-xs text-slate-600" dir="auto">
                  {trade.program}
                </span>
              </span>
            </p>
          )}
          {trade && (
            <Link
              href={`${href("/outline")}?trade=${encodeURIComponent(trade.id)}`}
              target="_blank"
              className="kq-link mt-2 inline-block text-xs"
            >
              {t.outline.seeOutline}
            </Link>
          )}
        </div>
      )}
      <div>
        <span className="mb-2 block text-sm font-semibold text-slate-800">{t.register.levelLabel}</span>
        <LevelPicker levels={data.levels} value={level} onChange={setLevel} />
      </div>
      <div>
        <span className="mb-2 block text-sm font-semibold text-slate-800">{t.register.languageLabel}</span>
        <TestLanguagePicker value={language} onChange={setLanguage} />
      </div>
      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap items-center gap-3">
        <PrimaryButton onClick={save} loading={saving}>
          {t.dashboard.saveChoice}
        </PrimaryButton>
        {onCancel && (
          <button type="button" onClick={onCancel} className="text-sm font-semibold text-slate-600 hover:underline">
            {t.common.cancel}
          </button>
        )}
      </div>
    </div>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "K";
}

export default function StudentDashboard() {
  const router = useRouter();
  const href = usePortalHref();
  const t = useT();
  const locale = useLocale();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [startingNew, setStartingNew] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/ai-test/me", { cache: "no-store" });
      if (response.status === 401) {
        await fetch("/api/ai-test/auth/logout", { method: "POST" }).catch(() => undefined);
        router.push(href("/login"));
        return;
      }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || t.common.loadError);
      setData(result as StudentDashboardData);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.loadError);
    }
  }, [router, href, t]);

  useEffect(() => {
    load();
    // Slip / review ke intezar mein har 60 second baad dobara check.
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 60_000);
    return () => window.clearInterval(timer);
    // Zaban badalne par `t` (aur `load`) naya → naye texts ke saath dobara load.
  }, [load]);

  if (error && !data) {
    return (
      <PageShell>
        <Card>
          <Alert>{error}</Alert>
          <PrimaryButton className="mt-4" onClick={load}>
            {t.common.retry}
          </PrimaryButton>
        </Card>
      </PageShell>
    );
  }
  if (!data) return <Spinner />;

  const { student, state, settings } = data;
  // Test se pehle: technology / level / zaban badlein. Pass ke baad: alag "naya test" card. "Dobara test band"
  // (blocked) par server "locked" deta hai — wahan koi chunao / naya test nahi (sirf admin kholta hai).
  const canChange = data.exam.mode !== "locked" && data.levels.length > 0;
  const showNewTestCard = canChange && state.stage === "passed";
  // "Pass" card ka unwan certificate se (jis test ka certificate hai) — student ka maujooda chunao baad mein badal
  // sakta hai (naya test / admin ka purana attempt dobara pass karna), certificate ka shoba / level nahi badalta.
  const passedHeading = data.certificate
    ? [data.certificate.texts[locale].technology, data.certificate.texts[locale].level].filter(Boolean).join(" — ")
    : [student.technologyName, student.levelName].filter(Boolean).join(" — ");
  const choiceDone = async () => {
    await load();
    setEditing(false);
    setStartingNew(false);
  };
  // Pichle certificates (naya test shuru karne ke baad bhi) — "passed" par upar wala bara certificate alag.
  const otherCertificates = data.certificates.filter((item) => item.code !== data.certificate?.code);
  const facts: Array<[string, string]> = [
    [t.dashboard.fatherName, [student.fatherName, student.fatherNameNative].filter(Boolean).join(" · ")],
    [t.dashboard.program, student.diplomaTypeName],
    [t.dashboard.trade, student.technologyName],
    [t.dashboard.level, student.levelName || t.dashboard.notChosen],
    [t.dashboard.testLanguage, LOCALE_INFO[student.testLanguage].label],
  ];

  return (
    <PageShell wide>
      <div className="space-y-5">
        {/* ── Profile ── */}
        <section className="kq-shadow overflow-hidden rounded-2xl border border-[#E4DDCC] bg-white">
          <div className="kq-ink overflow-hidden px-5 py-6 sm:px-8 sm:py-7">
            <Rosette small className="kq-spin-slow pointer-events-none absolute -end-16 -top-24 -z-10 w-72 text-[#E3B755] opacity-[0.2]" />
            <div className="flex items-center gap-4">
              <span dir="ltr" className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#E3B755]/15 text-xl font-bold text-[#F3DC96] ring-1 ring-[#E3B755]/40 sm:h-16 sm:w-16">
                {initials(student.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="kq-label text-[#E3B755]">{t.dashboard.welcome}</p>
                <h1 className="truncate text-xl font-bold text-white sm:text-2xl" dir="auto">
                  {student.name}
                  {student.nameNative && <span className="ms-2 text-base font-semibold text-slate-300 sm:text-lg">{student.nameNative}</span>}
                </h1>
                <p className="truncate text-sm text-slate-300" dir="ltr">
                  {student.email}
                </p>
              </div>
            </div>
          </div>
          <div className="p-5 sm:p-8">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {facts.map(([label, value]) => (
                <div key={label} className="rounded-xl border border-[#EEE8DA] bg-[#FBF9F4] px-4 py-3">
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="mt-0.5 text-sm font-bold text-slate-900" dir="auto">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            {canChange && !showNewTestCard && !editing && student.level && (
              <button type="button" onClick={() => setEditing(true)} className="kq-link mt-4 text-sm">
                {t.dashboard.change}
              </button>
            )}
            <div className="mt-6 border-t border-[#EEE8DA] pt-6">
              <p className="kq-label mb-4 text-slate-500">{t.dashboard.progress}</p>
              <Timeline stage={state.stage} />
            </div>
            {editing && canChange && !showNewTestCard && (
              <div className="mt-6 border-t border-[#EEE8DA] pt-6">
                {data.exam.mode === "new" && <p className="mb-4 text-sm leading-7 text-slate-600">{t.dashboard.newFeeNote}</p>}
                <ExamChooser data={data} onDone={choiceDone} onCancel={() => setEditing(false)} />
              </div>
            )}
          </div>
        </section>

        {state.stage === "payment" && <PaymentSection data={data} onDone={load} />}

        {(state.stage === "payment_pending" || state.stage === "waiting_allow") && (
          <Card>
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-50">
                <Clock className="h-6 w-6 text-amber-500" />
              </span>
              <div className="space-y-2">
                <h2 className="kq-display text-xl text-slate-900">{t.dashboard.slipReceived}</h2>
                <p className="text-base leading-8 text-slate-700">{t.dashboard.waitText(settings.waitHours)}</p>
                <p className="text-sm text-slate-500">{t.dashboard.autoRefresh}</p>
              </div>
            </div>
            <div className="mt-5">
              <FraudWarning text={settings.paymentWarning} />
            </div>
          </Card>
        )}

        {(state.stage === "ready" || state.stage === "in_progress") && (
          <Card className="text-center">
            {state.isRetake && student.resultStatus === "failed" && (
              <div className="mb-5 text-start">
                <Alert kind="warning">
                  {t.dashboard.notPassedBefore}
                  {student.resultReason && (
                    <>
                      {" "}
                      {t.common.reason} <b dir="auto">{student.resultReason}</b>
                    </>
                  )}{" "}
                  {t.dashboard.retakeAllowed}
                </Alert>
              </div>
            )}
            {state.stage === "ready" && !student.level ? (
              <div className="space-y-4 text-start">
                <Alert kind="warning">{t.dashboard.chooseLevelFirst}</Alert>
                <ExamChooser data={data} onDone={choiceDone} />
              </div>
            ) : (
              <>
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-teal-50 ring-1 ring-teal-600/10">
                  <PlayCircle className="h-8 w-8 text-teal-700" />
                </span>
                <p className="mx-auto mt-4 max-w-xl text-lg leading-8 text-slate-700">
                  {state.stage === "in_progress" ? t.dashboard.inProgress : t.dashboard.allowed}
                </p>
                {student.levelName && (
                  <p className="mt-3 inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-[#F2EDE1] px-4 py-1.5 text-sm text-slate-700">
                    <span className="font-semibold">{t.dashboard.assessmentFor}:</span>
                    <span>{student.levelName}</span>
                    <span className="text-slate-400">·</span>
                    <span>{LOCALE_INFO[student.testLanguage].label}</span>
                  </p>
                )}
                <p className="mx-auto mt-5 flex max-w-xl items-start gap-2.5 rounded-2xl border border-amber-300/70 bg-amber-50 p-3.5 text-start text-sm font-semibold leading-7 text-amber-900">
                  <IdCard className="mt-1 h-5 w-5 shrink-0" />
                  {t.dashboard.idReminder}
                </p>
                <div className="mt-6">
                  <Link
                    href={href("/test")}
                    className="kq-btn-brand inline-flex min-h-16 w-full items-center justify-center gap-3 rounded-full px-10 py-4 text-xl font-bold text-white sm:w-auto"
                  >
                    <PlayCircle className="h-7 w-7" />
                    {state.stage === "in_progress" ? t.dashboard.continueButton : t.dashboard.startButton}
                  </Link>
                </div>
                <p className="mt-4 text-xs text-slate-500">{t.dashboard.cameraNote}</p>
              </>
            )}
          </Card>
        )}

        {state.stage === "under_review" && (
          <Card>
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sky-50">
                <Clock className="h-6 w-6 text-sky-600" />
              </span>
              <div>
                <h2 className="kq-display text-xl text-slate-900">{t.dashboard.submittedTitle}</h2>
                <p className="mt-1 text-base text-slate-700">{t.dashboard.submittedBody}</p>
              </div>
            </div>
          </Card>
        )}

        {state.stage === "passed" && (
          <Card>
            <div className="mb-6 flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50">
                <Award className="h-7 w-7 text-emerald-600" />
              </span>
              <div>
                <h2 className="kq-display text-2xl text-emerald-800">{t.dashboard.passedTitle}</h2>
                <p className="mt-1 text-sm text-slate-600" dir="auto">
                  {passedHeading}
                </p>
              </div>
            </div>
            {data.certificate ? (
              <CertificateCard view={data.certificate} locale={locale} />
            ) : (
              <Alert kind="info">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" /> {t.dashboard.certPending}
                </span>
              </Alert>
            )}
          </Card>
        )}

        {state.stage === "blocked" && (
          <Card>
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-red-50">
                <XCircle className="h-7 w-7 text-red-600" />
              </span>
              <div className="space-y-2">
                <h2 className="kq-display text-xl text-red-800">{t.dashboard.failedTitle}</h2>
                {student.resultReason && (
                  <p className="text-base text-slate-800">
                    {t.common.reason} <b dir="auto">{student.resultReason}</b>
                  </p>
                )}
                <p className="text-sm text-slate-600">{t.dashboard.noRetake}</p>
              </div>
            </div>
          </Card>
        )}

        {/* ── Naya test: doosri technology ya agla level (pass ke baad / dobara test band) ── */}
        {showNewTestCard && (
          <Card>
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#F2EDE1] ring-1 ring-[#E3B755]/40">
                <PlusCircle className="h-6 w-6 text-[#8A6A1F]" />
              </span>
              <div className="min-w-0 flex-1 space-y-2">
                <h2 className="kq-display text-xl text-slate-900">{t.dashboard.newTestTitle}</h2>
                <p className="text-base leading-8 text-slate-700">{t.dashboard.newTestBody}</p>
                {!startingNew && (
                  <PrimaryButton className="mt-2" onClick={() => setStartingNew(true)}>
                    {t.dashboard.newTestButton}
                  </PrimaryButton>
                )}
              </div>
            </div>
            {startingNew && (
              <div className="mt-6 border-t border-[#EEE8DA] pt-6">
                <p className="mb-4 text-sm leading-7 text-slate-600">{t.dashboard.newFeeNote}</p>
                <ExamChooser data={data} onDone={choiceDone} onCancel={() => setStartingNew(false)} />
              </div>
            )}
          </Card>
        )}

        {/* ── Pichle certificates (har technology / level ka apna) ── */}
        {otherCertificates.length > 0 && (
          <Card>
            <h2 className="kq-display mb-4 text-xl text-slate-900">{t.dashboard.certificatesTitle}</h2>
            <ul className="divide-y divide-[#EEE8DA]">
              {otherCertificates.map((item) => (
                <li key={item.code} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span className="min-w-0">
                    <span className="block font-bold text-slate-900" dir="auto">
                      {item.technology}
                      {item.level ? <span className="ms-2 text-sm font-semibold text-slate-500">· {t.dashboard.levelN(item.level)}</span> : null}
                    </span>
                    <span className="kq-mono block text-xs text-slate-500" dir="ltr">
                      {item.code}
                      {!item.valid && ` · ${t.dashboard.certificateRevoked}`}
                    </span>
                  </span>
                  <Link href={href(`/verify/${item.code}`)} className="kq-link text-sm">
                    {t.dashboard.viewCertificate}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </PageShell>
  );
}
