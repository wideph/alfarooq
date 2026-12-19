"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { usePortalHref, useT } from "@/components/ai-test/portal/PortalProvider";
import { Alert, PrimaryButton, inputClass } from "@/components/ai-test/portal/ui";
import { normalizeCertificateCode } from "@/lib/ai-test/certificate-code";

// Certificate number likh kar /verify/KQ-... par.
export default function VerifyForm({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const href = usePortalHref();
  const t = useT();
  const [value, setValue] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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
        <span className="mb-1.5 block text-sm font-semibold text-slate-800">{t.verify.inputLabel}</span>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            className={`${inputClass} font-mono uppercase tracking-wider`}
            dir="ltr"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setBusy(false);
            }}
            placeholder="KQ-XXXX-XXXX-XXXX"
            maxLength={30}
            autoComplete="off"
            spellCheck={false}
          />
          <PrimaryButton type="submit" loading={busy} className="shrink-0">
            <Search className="h-5 w-5" /> {t.verify.submit}
          </PrimaryButton>
        </div>
      </label>
      <p className="text-xs leading-6 text-slate-500">{t.verify.howTo}</p>
      {error && <Alert>{error}</Alert>}
    </form>
  );
}
