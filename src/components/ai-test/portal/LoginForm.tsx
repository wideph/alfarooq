"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoginAside } from "@/components/ai-test/portal/AuthAside";
import Logo from "@/components/ai-test/portal/Logo";
import { usePortalHref, useT } from "@/components/ai-test/portal/PortalProvider";
import { Alert, AuthShell, Card, Field, PrimaryButton, inputClass, postJson } from "@/components/ai-test/portal/ui";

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
    <AuthShell aside={<LoginAside />}>
      <div className="mx-auto w-full max-w-md lg:pt-6">
        <Card>
          <div className="mb-7">
            <Logo className="h-12 w-12 lg:hidden" />
            <h1 className="kq-display mt-4 text-[1.75rem] text-[#0B1F3A] lg:mt-0">{t.login.title}</h1>
            <p className="mt-2 text-sm leading-7 text-slate-600">{t.login.subtitle}</p>
          </div>
          <form onSubmit={submit} className="space-y-5">
            <Field label={t.login.email}>
              <input
                className={inputClass}
                dir="ltr"
                type="email"
                inputMode="email"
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
            <button type="button" onClick={() => setShowReset((value) => !value)} aria-expanded={showReset} className="kq-link text-start">
              {t.login.forgot}
            </button>
            {showReset && (
              <Alert kind="info">
                {t.login.resetText}{" "}
                <b dir="ltr" className="select-all break-all">
                  {resetEmail}
                </b>
                <br />
                {t.login.resetNote}
              </Alert>
            )}
            <p className="text-slate-600">
              {t.login.newHere}{" "}
              <Link href={href("/guidelines")} className="kq-link">
                {t.login.readAndRegister}
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </AuthShell>
  );
}
