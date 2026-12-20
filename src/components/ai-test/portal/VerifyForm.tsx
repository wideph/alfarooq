"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, ShieldCheck } from "lucide-react";
import { usePortalHref, useT } from "@/components/ai-test/portal/PortalProvider";
import { inputClass, onDarkPrimaryLinkClass, primaryLinkClass } from "@/components/ai-test/portal/styles";
import { Alert } from "@/components/ai-test/portal/ui";
import { normalizeCertificateCode } from "@/lib/ai-test/certificate-code";

// Certificate number likh kar /verify/KQ-... par. tone "dark": gehre (navy) hisse ke andar.
export default function VerifyForm({ initial = "", tone = "light" }: { initial?: string; tone?: "light" | "dark" }) {
  const router = useRouter();
  const href = usePortalHref();
  const t = useT();
  const [value, setValue] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const dark = tone === "dark";

  function submit(event: FormEvent) {
    event.preventDefault();
    const code = normalizeCertificateCode(value);
    if (!code) {
      setError(t.verify.invalidFormat);
      return;
    }
    setError("");
    setBusy(true);
    router.push(href(`/verify/${code}`));
  }

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <label className="block">
        <span className={dark ? "sr-only" : "mb-1.5 block text-sm font-semibold text-slate-800"}>{t.verify.inputLabel}</span>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative min-w-0 flex-1" dir="ltr">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              className={`${inputClass} pl-12 font-mono uppercase tracking-wider`}
              dir="ltr"
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                setBusy(false);
              }}
              placeholder="KQ-XXXX-XXXX-XXXX"
              maxLength={30}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
            />
          </div>
          <button type="submit" disabled={busy} className={`${dark ? onDarkPrimaryLinkClass : primaryLinkClass} shrink-0 disabled:opacity-70`}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />} {t.verify.submit}
          </button>
        </div>
      </label>
      <p className={`text-xs leading-6 ${dark ? "text-slate-300" : "text-slate-500"}`}>{t.verify.howTo}</p>
      {error && <Alert>{error}</Alert>}
    </form>
  );
}
