"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Loader2, PlayCircle, Upload, XCircle } from "lucide-react";
import LevelPicker from "@/components/ai-test/portal/LevelPicker";
import { usePortalHref } from "@/components/ai-test/portal/PortalProvider";
import {
  Alert,
  BankDetails,
  Card,
  Field,
  FraudWarning,
  PrimaryButton,
  Title,
  inputClass,
  postJson,
} from "@/components/ai-test/portal/ui";
import type { StudentDashboardData } from "@/lib/ai-test/dashboard";
import { feeText, waitText } from "@/lib/ai-test/texts";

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

function PaymentSection({ data, onDone }: { data: StudentDashboardData; onDone: () => void }) {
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
    if (!code.trim()) return setError("ڈسکاؤنٹ کوڈ لکھیں۔");
    setChecking(true);
    try {
      const result = await postJson<{ code: string; discountAmount: number; amountDue: number }>(
        "/api/ai-test/discount",
        { code }
      );
      setApplied(result);
    } catch (err) {
      setApplied(null);
      setError(err instanceof Error ? err.message : "کوڈ درست نہیں۔");
    } finally {
      setChecking(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!fullDiscount && !file) return setError("ادائیگی کی سلپ منتخب کریں۔");
    setSubmitting(true);
    try {
      const form = new FormData();
      if (applied) form.set("code", applied.code);
      if (!fullDiscount && file) {
        const ready = await shrinkImage(file);
        if (ready.size > 4 * MB) throw new Error("سلپ کی فائل 4 MB سے بڑی ہے — چھوٹی تصویر لگائیں۔");
        form.set("slip", ready);
      }
      const response = await fetch("/api/ai-test/payment", { method: "POST", body: form });
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(result.error || "سلپ جمع نہیں ہو سکی۔");
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "سلپ جمع نہیں ہو سکی۔");
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <Title>ٹیسٹ فیس کی ادائیگی</Title>
      {state.isRetake && student.resultStatus === "failed" && (
        <div className="mb-4">
          <Alert kind="warning">
            اس فیس پر آپ کے ٹیسٹ کے مواقع استعمال ہو چکے ہیں۔ دوبارہ ٹیسٹ کے لیے نئی فیس جمع کروائیں۔
          </Alert>
        </div>
      )}
      {state.lastPaymentRejected && latestPayment && (
        <div className="mb-4">
          <Alert>
            آپ کی پچھلی سلپ منظور نہیں ہوئی۔
            {latestPayment.adminNote && (
              <>
                {" "}وجہ: <b>{latestPayment.adminNote}</b>
              </>
            )}{" "}
            براہ کرم درست سلپ دوبارہ اپ لوڈ کریں۔
          </Alert>
        </div>
      )}

      <div className="space-y-4">
        <FraudWarning text={settings.paymentWarning} />
        <p className="text-sm font-semibold text-slate-700">صرف اس اکاؤنٹ میں ادائیگی کریں:</p>
        <BankDetails bank={settings} />
        <p className="ait-nastaliq text-lg text-slate-900">{feeText(settings.feeAmount)}</p>
        <Alert kind="info">
          <span className="flex items-start gap-2">
            <Clock className="mt-1 h-4 w-4 shrink-0" />
            {waitText(settings.waitHours)}
          </span>
        </Alert>
      </div>

      <form onSubmit={submit} className="mt-6 space-y-5 border-t border-slate-100 pt-6">
        <Field label="فیس ڈسکاؤنٹ کوڈ (اگر ہو)">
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
              className="shrink-0 rounded-xl border border-primary-300 bg-primary-50 px-4 text-sm font-semibold text-primary-700 hover:bg-primary-100 disabled:opacity-60"
            >
              {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : "لاگو کریں"}
            </button>
          </div>
        </Field>
        {applied && (
          <Alert kind="success">
            ڈسکاؤنٹ: <b>{applied.discountAmount.toLocaleString("en-US")}</b> روپے —{" "}
            {fullDiscount ? (
              <b>پوری فیس معاف ہے، سلپ کی ضرورت نہیں۔</b>
            ) : (
              <>
                باقی فیس <b>{applied.amountDue.toLocaleString("en-US")}</b> روپے اوپر دیے گئے اکاؤنٹ میں جمع کروا کر سلپ اپ لوڈ کریں۔
              </>
            )}
          </Alert>
        )}

        {!fullDiscount && (
          <Field label={`ادائیگی کی سلپ (${amountDue.toLocaleString("en-US")} روپے) — تصویر یا PDF`}>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center hover:border-primary-400">
              <Upload className="h-7 w-7 text-slate-500" />
              <span className="text-sm text-slate-700">{file ? file.name : "سلپ منتخب کرنے کے لیے یہاں دبائیں"}</span>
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
          {fullDiscount ? "کوڈ کے ساتھ جمع کریں" : "سلپ جمع کریں"}
        </PrimaryButton>
      </form>
    </Card>
  );
}

// Qabiliyat ka level chunna / badalna (test shuru hone se pehle).
function LevelChooser({
  data,
  onDone,
  onCancel,
}: {
  data: StudentDashboardData;
  onDone: () => Promise<void>;
  onCancel?: () => void;
}) {
  const [level, setLevel] = useState<number | null>(data.student.level);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (!level) return setError("اپنی قابلیت کا لیول منتخب کریں۔");
    setSaving(true);
    setError("");
    try {
      await postJson("/api/ai-test/me/level", { level });
      await onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "لیول محفوظ نہیں ہو سکا۔");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 text-right">
      <LevelPicker levels={data.levels} value={level} onChange={setLevel} />
      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap items-center gap-3">
        <PrimaryButton onClick={save} loading={saving}>
          لیول محفوظ کریں
        </PrimaryButton>
        {onCancel && (
          <button type="button" onClick={onCancel} className="text-sm font-semibold text-slate-600">
            واپس
          </button>
        )}
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const router = useRouter();
  const href = usePortalHref();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [error, setError] = useState("");
  const [editingLevel, setEditingLevel] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/ai-test/me", { cache: "no-store" });
      if (response.status === 401) {
        await fetch("/api/ai-test/auth/logout", { method: "POST" }).catch(() => undefined);
        router.push(href("/login"));
        return;
      }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "معلومات لوڈ نہیں ہو سکیں۔");
      setData(result as StudentDashboardData);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "معلومات لوڈ نہیں ہو سکیں۔");
    }
  }, [router, href]);

  useEffect(() => {
    load();
    // Slip / review ke intezar mein har 60 second baad dobara check.
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [load]);

  if (error && !data) {
    return (
      <Card>
        <Alert>{error}</Alert>
        <PrimaryButton className="mt-4" onClick={load}>
          دوبارہ کوشش کریں
        </PrimaryButton>
      </Card>
    );
  }
  if (!data) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    );
  }

  const { student, state, settings } = data;
  const canChangeLevel =
    !["in_progress", "under_review", "passed"].includes(state.stage) && student.resultStatus !== "pending" && data.levels.length > 0;
  const levelDone = async () => {
    await load();
    setEditingLevel(false);
  };

  return (
    <div className="space-y-5">
      <Card>
        <p className="text-sm text-slate-500">خوش آمدید</p>
        <h1 className="ait-nastaliq text-2xl text-slate-900">{student.name}</h1>
        <div className="mt-2 grid gap-1 text-sm text-slate-700 sm:grid-cols-2">
          <div>والد کا نام: <b>{student.fatherName}</b></div>
          <div dir="ltr" className="text-right sm:text-left">{student.email}</div>
          <div>ڈپلومہ: <b>{student.diplomaTypeName}</b></div>
          <div>ٹیکنالوجی: <b>{student.technologyName}</b></div>
          <div className="sm:col-span-2">
            لیول: <b>{student.levelName || "ابھی منتخب نہیں کیا"}</b>
            {canChangeLevel && !editingLevel && student.level && (
              <button
                type="button"
                onClick={() => setEditingLevel(true)}
                className="mr-3 text-sm font-semibold text-primary-700 underline-offset-4 hover:underline"
              >
                لیول تبدیل کریں
              </button>
            )}
          </div>
        </div>
        {editingLevel && canChangeLevel && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <LevelChooser data={data} onDone={levelDone} onCancel={() => setEditingLevel(false)} />
          </div>
        )}
      </Card>

      {state.stage === "payment" && <PaymentSection data={data} onDone={load} />}

      {(state.stage === "payment_pending" || state.stage === "waiting_allow") && (
        <Card>
          <div className="flex items-start gap-3">
            <Clock className="mt-1 h-7 w-7 shrink-0 text-amber-500" />
            <div className="space-y-2">
              <h2 className="ait-nastaliq text-xl text-slate-900">آپ کی سلپ موصول ہو گئی ہے</h2>
              <p className="ait-nastaliq text-base text-slate-700">{waitText(settings.waitHours)}</p>
              <p className="text-sm text-slate-500">یہ صفحہ وقتاً فوقتاً خود اپ ڈیٹ ہوتا رہے گا۔</p>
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
            <div className="mb-4 text-right">
              <Alert kind="warning">
                آپ پچھلے ٹیسٹ میں کامیاب نہیں ہو سکے۔
                {student.resultReason && (
                  <>
                    {" "}وجہ: <b>{student.resultReason}</b>
                  </>
                )}{" "}
                آپ اسی فیس میں ایک بار دوبارہ ٹیسٹ دے سکتے ہیں۔
              </Alert>
            </div>
          )}
          {state.stage === "ready" && !student.level ? (
            <div className="space-y-4">
              <Alert kind="warning">ٹیسٹ شروع کرنے سے پہلے اپنی قابلیت کا لیول منتخب کریں — سوالات اسی لیول کے مطابق بنیں گے۔</Alert>
              <LevelChooser data={data} onDone={levelDone} />
            </div>
          ) : (
            <>
              <p className="ait-nastaliq mb-5 text-lg text-slate-700">
                {state.stage === "in_progress"
                  ? "آپ کا ٹیسٹ ادھورا ہے — جہاں چھوڑا تھا وہیں سے جاری رکھیں۔"
                  : "آپ کو ٹیسٹ دینے کی اجازت مل گئی ہے۔ تیار ہوں تو نیچے والا بٹن دبائیں۔"}
              </p>
              <Link
                href={href("/test")}
                className="inline-flex min-h-16 items-center justify-center gap-3 rounded-3xl bg-emerald-600 px-10 py-4 text-xl font-bold text-white shadow-lg transition hover:bg-emerald-700"
              >
                <PlayCircle className="h-7 w-7" />
                {state.stage === "in_progress" ? "ٹیسٹ جاری رکھیں" : "Click to Test"}
              </Link>
              {student.levelName && state.stage === "ready" && (
                <p className="mt-3 text-sm text-slate-600">
                  آپ کا ٹیسٹ <b>{student.levelName}</b> کے مطابق ہو گا۔
                </p>
              )}
              <p className="mt-4 text-xs text-slate-500">ٹیسٹ کے دوران کیمرہ اور مائیک آن رہیں گے اور پورا ٹیسٹ ریکارڈ ہو گا۔</p>
            </>
          )}
        </Card>
      )}

      {state.stage === "under_review" && (
        <Card>
          <div className="flex items-start gap-3">
            <Clock className="mt-1 h-7 w-7 shrink-0 text-sky-500" />
            <div>
              <h2 className="ait-nastaliq text-xl text-slate-900">آپ کا ٹیسٹ جمع ہو چکا ہے</h2>
              <p className="ait-nastaliq text-base text-slate-700">نتیجہ جائزے کے بعد یہیں دکھایا جائے گا۔</p>
            </div>
          </div>
        </Card>
      )}

      {state.stage === "passed" && (
        <Card>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-1 h-8 w-8 shrink-0 text-emerald-600" />
            <div>
              <h2 className="ait-nastaliq text-2xl text-emerald-800">مبارک ہو! آپ ٹیسٹ میں کامیاب ہو گئے ہیں۔</h2>
              <p className="text-sm text-slate-600">
                ٹیکنالوجی: {student.technologyName}
                {student.levelName ? ` — ${student.levelName}` : ""}
              </p>
            </div>
          </div>
        </Card>
      )}

      {state.stage === "blocked" && (
        <Card>
          <div className="flex items-start gap-3">
            <XCircle className="mt-1 h-8 w-8 shrink-0 text-red-600" />
            <div className="space-y-2">
              <h2 className="ait-nastaliq text-xl text-red-800">آپ ٹیسٹ میں کامیاب نہیں ہو سکے۔</h2>
              {student.resultReason && (
                <p className="text-base text-slate-800">
                  وجہ: <b>{student.resultReason}</b>
                </p>
              )}
              <p className="text-sm text-slate-600">دوبارہ ٹیسٹ کی اجازت نہیں — مزید معلومات کے لیے ادارے سے رابطہ کریں۔</p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
