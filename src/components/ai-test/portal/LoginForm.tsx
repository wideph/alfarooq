"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePortalHref } from "@/components/ai-test/portal/PortalProvider";
import { Alert, Card, Field, PrimaryButton, Title, inputClass, postJson } from "@/components/ai-test/portal/ui";
import { RESET_PASSWORD_TEXT } from "@/lib/ai-test/texts";

export default function LoginForm({ resetEmail }: { resetEmail: string }) {
  const router = useRouter();
  const href = usePortalHref();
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
      await postJson("/api/ai-test/auth/login", { email, password });
      router.push(href("/dashboard"));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "لاگ اِن نہیں ہو سکا۔");
      setLoading(false);
    }
  }

  return (
    <Card>
      <Title>لاگ اِن کریں</Title>
      <form onSubmit={submit} className="space-y-5">
        <Field label="ای میل ایڈریس (یوزر نیم)">
          <input
            className={inputClass}
            dir="ltr"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </Field>
        <Field label="پاس ورڈ">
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
        <PrimaryButton type="submit" loading={loading} className="w-full sm:w-auto">
          لاگ اِن
        </PrimaryButton>
      </form>

      <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm">
        <button type="button" onClick={() => setShowReset((value) => !value)} className="font-semibold text-primary-700">
          پاس ورڈ بھول گئے / تبدیل کرنا ہے؟
        </button>
        {showReset && (
          <Alert kind="info">
            {RESET_PASSWORD_TEXT} <b dir="ltr" className="select-all">{resetEmail}</b>
            <br />
            ای میل میں اپنا رجسٹرڈ ای میل، نام اور والد کا نام ضرور لکھیں۔
          </Alert>
        )}
        <p>
          نیا اکاؤنٹ؟{" "}
          <Link href={href("/")} className="font-semibold text-primary-700">
            پہلے ہدایات پڑھیں اور رجسٹر کریں
          </Link>
        </p>
      </div>
    </Card>
  );
}
