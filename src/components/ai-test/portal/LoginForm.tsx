"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "@/components/ai-test/portal/Logo";
import { usePortalHref, useT } from "@/components/ai-test/portal/PortalProvider";
import { Alert, Card, Field, PrimaryButton, inputClass, postJson } from "@/components/ai-test/portal/ui";

export default function LoginForm({ resetEmail }: { resetEmail: string }) {
  const router = useRouter();
  const href = usePortalHref();
  const t = useT();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showReset, setShowReset] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await postJson("/api/ai-test/auth/login", { email, password }, t.login.failed);
      router.push(href("/dashboard"));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.login.failed);
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10 sm:py-16">
      <Card>
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo className="h-12 w-12" />
          <h1 className="kq-display mt-4 text-2xl text-slate-900">{t.login.title}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.login.subtitle}</p>
        </div>
        <form onSubmit={submit} className="space-y-5">
          <Field label={t.login.email}>
            <input
              className={inputClass}
              dir="ltr"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </Field>
          <Field label={t.login.password}>
            <input
              className={inputClass}
              dir="ltr"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </Field>
          {error && <Alert>{error}</Alert>}
          <PrimaryButton type="submit" loading={loading} className="w-full">
            {t.login.submit}
          </PrimaryButton>
        </form>

        <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm">
          <button type="button" onClick={() => setShowReset((value) => !value)} className="font-semibold text-teal-700 hover:underline">
            {t.login.forgot}
          </button>
          {showReset && (
            <Alert kind="info">
              {t.login.resetText}{" "}
              <b dir="ltr" className="select-all">
                {resetEmail}
              </b>
              <br />
              {t.login.resetNote}
            </Alert>
          )}
          <p className="text-slate-600">
            {t.login.newHere}{" "}
            <Link href={`${href("/")}#guidelines`} className="font-semibold text-teal-700 hover:underline">
              {t.login.readAndRegister}
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
}
