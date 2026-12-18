"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight } from "lucide-react";
import LevelPicker from "@/components/ai-test/portal/LevelPicker";
import { usePortalHref } from "@/components/ai-test/portal/PortalProvider";
import { Alert, Card, Field, PrimaryButton, Title, inputClass, postJson } from "@/components/ai-test/portal/ui";
import { RESET_PASSWORD_TEXT } from "@/lib/ai-test/texts";
import type { PublicLevel } from "@/lib/ai-test/levels";

type Diploma = { id: string; name: string; technologies: Array<{ id: string; name: string }> };

export default function RegisterForm({
  diplomas,
  levels,
  dataDisclaimer,
  resetEmail,
}: {
  diplomas: Diploma[];
  levels: PublicLevel[];
  dataDisclaimer: string;
  resetEmail: string;
}) {
  const router = useRouter();
  const href = usePortalHref();
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [diplomaTypeId, setDiplomaTypeId] = useState("");
  const [technologyId, setTechnologyId] = useState("");
  const [level, setLevel] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const diploma = useMemo(() => diplomas.find((item) => item.id === diplomaTypeId) || null, [diplomas, diplomaTypeId]);
  const technology = diploma?.technologies.find((item) => item.id === technologyId) || null;
  const chosenLevel = levels.find((item) => item.level === level) || null;

  function nextStep(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (name.trim().length < 2) return setError("اپنا پورا نام لکھیں۔");
    if (fatherName.trim().length < 2) return setError("والد کا پورا نام لکھیں۔");
    if (!diploma) return setError("ڈپلومہ کی قسم منتخب کریں۔");
    if (!technology) return setError("اپنی ٹیکنالوجی منتخب کریں۔");
    if (!chosenLevel) return setError("اپنی قابلیت کا لیول منتخب کریں۔");
    if (!checked) return setError("نام اور والد کا نام چیک کر کے تصدیق والا خانہ منتخب کریں۔");
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password.length < 6) return setError("پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے۔");
    if (password !== confirm) return setError("دونوں پاس ورڈ ایک جیسے نہیں ہیں۔");
    setLoading(true);
    try {
      await postJson("/api/ai-test/auth/register", {
        name,
        fatherName,
        diplomaTypeId,
        technologyId,
        level,
        email,
        password,
        disclaimerAccepted: checked,
      });
      router.push(href("/dashboard"));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "رجسٹریشن نہیں ہو سکی۔");
      setLoading(false);
    }
  }

  if (diplomas.length === 0 || levels.length === 0) {
    return (
      <Card>
        <Title>رجسٹریشن</Title>
        <Alert kind="warning">ابھی کوئی ڈپلومہ / ٹیکنالوجی شامل نہیں کی گئی۔ براہ کرم بعد میں کوشش کریں۔</Alert>
      </Card>
    );
  }

  if (step === 1) {
    return (
      <Card>
        <Title>اپنی معلومات درج کریں</Title>
        <form onSubmit={nextStep} className="space-y-5">
          <Field label="آپ کا نام">
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" />
          </Field>
          <Field label="والد کا نام">
            <input className={inputClass} value={fatherName} onChange={(e) => setFatherName(e.target.value)} maxLength={80} />
          </Field>
          <Field label="ڈپلومہ کی قسم">
            <select
              className={inputClass}
              value={diplomaTypeId}
              onChange={(e) => {
                setDiplomaTypeId(e.target.value);
                setTechnologyId("");
              }}
            >
              <option value="">— منتخب کریں —</option>
              {diplomas.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="آپ کی ٹیکنالوجی">
            <select
              className={inputClass}
              value={technologyId}
              onChange={(e) => setTechnologyId(e.target.value)}
              disabled={!diploma}
            >
              <option value="">{diploma ? "— منتخب کریں —" : "پہلے ڈپلومہ منتخب کریں"}</option>
              {diploma?.technologies.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-slate-800">آپ کی قابلیت کا لیول</span>
            <LevelPicker levels={levels} value={level} onChange={setLevel} />
          </div>

          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4">
            <p className="mb-3 flex gap-2 text-amber-900">
              <AlertTriangle className="mt-1 h-5 w-5 shrink-0" />
              <span className="ait-nastaliq text-base">{dataDisclaimer}</span>
            </p>
            {(name || fatherName) && (
              <p className="mb-3 rounded-xl bg-white px-3 py-2 text-sm text-slate-800">
                نام: <b>{name || "—"}</b> &nbsp;|&nbsp; والد کا نام: <b>{fatherName || "—"}</b>
              </p>
            )}
            <label className="flex items-center gap-3 text-sm font-semibold text-slate-800">
              <input type="checkbox" className="h-5 w-5" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
              میں نے اپنا نام اور والد کا نام اچھی طرح چیک کر لیا ہے، یہ درست ہیں۔
            </label>
          </div>

          {error && <Alert>{error}</Alert>}
          <PrimaryButton type="submit" className="w-full sm:w-auto">
            اگلا مرحلہ
          </PrimaryButton>
        </form>
      </Card>
    );
  }

  return (
    <Card>
      <button
        type="button"
        onClick={() => setStep(1)}
        className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-700"
      >
        <ArrowRight className="h-4 w-4" /> واپس
      </button>
      <Title>لاگ اِن کے لیے ای میل اور پاس ورڈ بنائیں</Title>
      <div className="mb-5 rounded-2xl bg-slate-50 p-4 text-sm leading-8 text-slate-700">
        <div>نام: <b>{name}</b></div>
        <div>والد کا نام: <b>{fatherName}</b></div>
        <div>ڈپلومہ: <b>{diploma?.name}</b> — ٹیکنالوجی: <b>{technology?.name}</b></div>
        <div>لیول: <b>{chosenLevel?.name}</b></div>
      </div>
      <form onSubmit={submit} className="space-y-5">
        <Field label="ای میل ایڈریس (یہی آپ کا یوزر نیم ہو گا)">
          <input
            className={inputClass}
            dir="ltr"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="name@example.com"
          />
        </Field>
        <Field label="پاس ورڈ" hint="کم از کم 6 حروف۔ اگلی بار اسی سے لاگ اِن کریں۔">
          <input
            className={inputClass}
            dir="ltr"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
        </Field>
        <Field label="پاس ورڈ دوبارہ لکھیں">
          <input
            className={inputClass}
            dir="ltr"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
          />
        </Field>
        <Alert kind="info">
          پاس ورڈ یاد رکھیں۔ {RESET_PASSWORD_TEXT}{" "}
          <b dir="ltr" className="select-all">{resetEmail}</b>
        </Alert>
        {error && <Alert>{error}</Alert>}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <PrimaryButton type="submit" loading={loading}>
            اکاؤنٹ بنائیں
          </PrimaryButton>
          <Link href={href("/login")} className="text-sm font-semibold text-primary-700">
            پہلے سے اکاؤنٹ ہے؟ لاگ اِن کریں
          </Link>
        </div>
      </form>
    </Card>
  );
}
