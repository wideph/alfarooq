"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, IdCard } from "lucide-react";
import { RegisterAside } from "@/components/ai-test/portal/AuthAside";
import LevelPicker, { TestLanguagePicker } from "@/components/ai-test/portal/LevelPicker";
import { useLocale, usePortalHref, useT } from "@/components/ai-test/portal/PortalProvider";
import {
  Alert,
  AuthShell,
  Card,
  Field,
  PageShell,
  PrimaryButton,
  SecondaryButton,
  SectionLabel,
  Title,
  inputClass,
  postJson,
} from "@/components/ai-test/portal/ui";
import { LOCALE_INFO, type Locale } from "@/lib/ai-test/i18n";
import type { PublicLevel } from "@/lib/ai-test/levels";
import { cleanName, isLatinName, isNativeName } from "@/lib/ai-test/names";

type Diploma = { id: string; name: string; technologies: Array<{ id: string; name: string }> };

const MIN_PASSWORD = 6;

function Stepper({ step, labels }: { step: number; labels: string[] }) {
  return (
    // Bari screen par yahi qadam saath wale panel mein hain (AuthAside).
    <ol className="mb-8 grid grid-cols-3 gap-2 lg:hidden">
      {labels.map((label, index) => {
        const number = index + 1;
        const done = number < step;
        const active = number === step;
        return (
          <li key={label} className="flex flex-col gap-2">
            <span className={`h-1.5 rounded-full ${done || active ? "bg-teal-600" : "bg-slate-200"}`} />
            <span
              className={`flex items-center gap-1.5 text-xs font-semibold sm:text-sm ${
                active ? "text-teal-800" : done ? "text-slate-700" : "text-slate-400"
              }`}
            >
              <span
                className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[0.65rem] ${
                  done ? "bg-teal-600 text-white" : active ? "bg-teal-100 text-teal-800" : "bg-slate-100 text-slate-500"
                }`}
              >
                {done ? <Check className="h-3 w-3" /> : number}
              </span>
              <span className="truncate">{label}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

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
  const t = useT();
  const locale = useLocale();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [showNative, setShowNative] = useState(false);
  const [nameNative, setNameNative] = useState("");
  const [fatherNameNative, setFatherNameNative] = useState("");
  const [checked, setChecked] = useState(false);
  const [diplomaTypeId, setDiplomaTypeId] = useState("");
  const [technologyId, setTechnologyId] = useState("");
  const [level, setLevel] = useState<number | null>(null);
  const [testLanguage, setTestLanguage] = useState<Locale | null>(locale);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const diploma = useMemo(() => diplomas.find((item) => item.id === diplomaTypeId) || null, [diplomas, diplomaTypeId]);
  const technology = diploma?.technologies.find((item) => item.id === technologyId) || null;
  const chosenLevel = levels.find((item) => item.level === level) || null;

  function go(next: 1 | 2 | 3) {
    setError("");
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function submitPersonal(event: FormEvent) {
    event.preventDefault();
    setError("");
    const cleanFull = cleanName(name);
    const cleanFather = cleanName(fatherName);
    if (cleanFull.length < 2) return setError(t.err.name);
    if (!isLatinName(cleanFull)) return setError(t.err.nameLatin);
    if (cleanFather.length < 2) return setError(t.err.father);
    if (!isLatinName(cleanFather)) return setError(t.err.fatherLatin);
    if (showNative && (!isNativeName(cleanName(nameNative)) || !isNativeName(cleanName(fatherNameNative)))) {
      return setError(t.err.nativeScript);
    }
    if (!checked) return setError(t.err.confirmDetails);
    go(2);
  }

  function submitProgram(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!diploma) return setError(t.err.diploma);
    if (!technology) return setError(t.err.technology);
    if (!chosenLevel) return setError(t.err.level);
    if (!testLanguage) return setError(t.err.language);
    go(3);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password.length < MIN_PASSWORD) return setError(t.err.passwordShort(MIN_PASSWORD));
    if (password !== confirm) return setError(t.err.passwordMismatch);
    setLoading(true);
    try {
      await postJson(
        "/api/ai-test/auth/register",
        {
          name,
          fatherName,
          nameNative: showNative ? nameNative : "",
          fatherNameNative: showNative ? fatherNameNative : "",
          diplomaTypeId,
          technologyId,
          level,
          testLanguage,
          email,
          password,
          disclaimerAccepted: checked,
        },
        t.common.genericError
      );
      router.push(href("/dashboard"));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.genericError);
      setLoading(false);
    }
  }

  if (diplomas.length === 0 || levels.length === 0) {
    return (
      <PageShell>
        <Card>
          <Title>{t.register.title}</Title>
          <Alert kind="warning">{t.register.notOpen}</Alert>
        </Card>
      </PageShell>
    );
  }

  const labels = [t.register.stepPersonal, t.register.stepProgram, t.register.stepAccount];
  const summary: Array<[string, string]> = [
    [t.register.nameLabel, [cleanName(name), showNative ? cleanName(nameNative) : ""].filter(Boolean).join(" · ")],
    [t.register.fatherLabel, [cleanName(fatherName), showNative ? cleanName(fatherNameNative) : ""].filter(Boolean).join(" · ")],
    [t.register.diplomaLabel, diploma?.name || ""],
    [t.register.techLabel, technology?.name || ""],
    [t.register.levelLabel, chosenLevel?.name || ""],
    [t.register.languageLabel, testLanguage ? LOCALE_INFO[testLanguage].label : ""],
  ];

  return (
    <AuthShell aside={<RegisterAside step={step} />}>
      <Card>
        <div className="lg:hidden">
          <Title sub={t.register.subtitle}>{t.register.title}</Title>
        </div>
        <Stepper step={step} labels={labels} />

        {step === 1 && (
          <form onSubmit={submitPersonal} className="space-y-5" noValidate>
            <SectionLabel index={1}>{t.register.stepPersonal}</SectionLabel>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t.register.nameLabel} hint={t.register.nameHint}>
                <input
                  className={inputClass}
                  dir="ltr"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  autoComplete="name"
                  placeholder="Muhammad Ali"
                />
              </Field>
              <Field label={t.register.fatherLabel}>
                <input
                  className={inputClass}
                  dir="ltr"
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  maxLength={80}
                  placeholder="Muhammad Aslam"
                />
              </Field>
            </div>
            <p className="flex items-start gap-2.5 rounded-2xl border border-teal-200/70 bg-teal-50/70 p-3.5 text-sm leading-7 text-teal-900">
              <IdCard className="mt-1 h-5 w-5 shrink-0 text-teal-700" />
              {t.register.idNote}
            </p>

            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-semibold text-teal-800">
              <input
                type="checkbox"
                className="h-5 w-5 shrink-0 accent-teal-700"
                checked={showNative}
                onChange={(e) => setShowNative(e.target.checked)}
              />
              {t.register.nativeToggle}
            </label>
            {showNative && (
              <div className="grid gap-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                <Field label={t.register.nativeName} hint={t.register.nativeHint}>
                  <input
                    className={inputClass}
                    dir="rtl"
                    value={nameNative}
                    onChange={(e) => setNameNative(e.target.value)}
                    maxLength={80}
                    placeholder="محمد علی"
                  />
                </Field>
                <Field label={t.register.nativeFather}>
                  <input
                    className={inputClass}
                    dir="rtl"
                    value={fatherNameNative}
                    onChange={(e) => setFatherNameNative(e.target.value)}
                    maxLength={80}
                    placeholder="محمد اسلم"
                  />
                </Field>
              </div>
            )}

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <p className="mb-3 flex gap-2 text-amber-900">
                <AlertTriangle className="mt-1 h-5 w-5 shrink-0" />
                <span dir="auto" className="kq-prose text-[0.95rem]">
                  {dataDisclaimer}
                </span>
              </p>
              {(name || fatherName) && (
                <p className="mb-3 rounded-xl bg-white px-3 py-2 text-sm text-slate-800" dir="ltr">
                  <b>{cleanName(name) || "—"}</b> · <span className="text-slate-500">{cleanName(fatherName) || "—"}</span>
                </p>
              )}
              <label className="flex items-start gap-3 text-sm font-semibold text-slate-800">
                <input
                  type="checkbox"
                  className="mt-1 h-5 w-5 accent-teal-700"
                  checked={checked}
                  onChange={(e) => setChecked(e.target.checked)}
                />
                {t.register.confirmDetails}
              </label>
            </div>

            {error && <Alert>{error}</Alert>}
            <PrimaryButton type="submit" className="w-full sm:w-auto">
              {t.register.next}
            </PrimaryButton>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={submitProgram} className="space-y-6" noValidate>
            <SectionLabel index={2}>{t.register.stepProgram}</SectionLabel>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t.register.diplomaLabel}>
                <select
                  className={inputClass}
                  value={diplomaTypeId}
                  onChange={(e) => {
                    setDiplomaTypeId(e.target.value);
                    setTechnologyId("");
                  }}
                >
                  <option value="">{t.register.choose}</option>
                  {diplomas.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t.register.techLabel}>
                <select
                  className={inputClass}
                  value={technologyId}
                  onChange={(e) => setTechnologyId(e.target.value)}
                  disabled={!diploma}
                >
                  <option value="">{diploma ? t.register.choose : t.register.chooseDiplomaFirst}</option>
                  {diploma?.technologies.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div>
              <span className="mb-2 block text-sm font-semibold text-slate-800">{t.register.levelLabel}</span>
              <LevelPicker levels={levels} value={level} onChange={setLevel} />
            </div>
            <div>
              <span className="mb-2 block text-sm font-semibold text-slate-800">{t.register.languageLabel}</span>
              <TestLanguagePicker value={testLanguage} onChange={setTestLanguage} />
            </div>
            {error && <Alert>{error}</Alert>}
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <SecondaryButton onClick={() => go(1)}>{t.common.back}</SecondaryButton>
              <PrimaryButton type="submit">{t.register.next}</PrimaryButton>
            </div>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={submit} className="space-y-5" noValidate>
            <SectionLabel index={3}>{t.register.stepAccount}</SectionLabel>
            <div className="rounded-2xl border border-slate-200 bg-[#F7F9FC] p-4 text-sm">
              <p className="mb-3 text-xs font-bold text-slate-500">{t.register.review}</p>
              <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                {summary.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-slate-500">{label}</dt>
                    <dd className="font-semibold text-slate-900" dir="auto">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <Field label={t.register.emailLabel}>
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
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t.register.passwordLabel} hint={t.register.passwordHint(MIN_PASSWORD)}>
                <input
                  className={inputClass}
                  dir="ltr"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </Field>
              <Field label={t.register.confirmLabel}>
                <input
                  className={inputClass}
                  dir="ltr"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  autoComplete="new-password"
                />
              </Field>
            </div>
            <Alert kind="info">
              {t.register.keepPassword} {t.login.resetText}{" "}
              <b dir="ltr" className="select-all">
                {resetEmail}
              </b>
            </Alert>
            {error && <Alert>{error}</Alert>}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
              <SecondaryButton onClick={() => go(2)}>{t.common.back}</SecondaryButton>
              <PrimaryButton type="submit" loading={loading}>
                {t.register.submit}
              </PrimaryButton>
            </div>
          </form>
        )}
        <p className="mt-6 border-t border-slate-100 pt-5 text-sm">
          <Link href={href("/login")} className="kq-link">
            {t.register.haveAccount}
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}
