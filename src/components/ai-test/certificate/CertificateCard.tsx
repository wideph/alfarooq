"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Download, FileStack, Loader2, ShieldCheck } from "lucide-react";
import { buildCertificatePdf, renderCertificateCanvas } from "@/components/ai-test/certificate/draw";
import { LOCALES, LOCALE_INFO, getDict, type Locale } from "@/lib/ai-test/i18n";
import type { CertificateView } from "@/lib/ai-test/certificates";

// Certificate ki tasveer (canvas) — dashboard, verify page aur admin teeno jagah.
export function CertificatePreview({ view, locale, className = "" }: { view: CertificateView; locale: Locale; className?: string }) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [src, setSrc] = useState("");
  const [failed, setFailed] = useState(false);
  // Dashboard har minute naya object deta hai — tasveer sirf asal tabdeeli par dobara.
  const viewJson = JSON.stringify(view);

  useEffect(() => {
    let cancelled = false;
    const scope = boxRef.current;
    if (!scope) return;
    setFailed(false);
    renderCertificateCanvas(JSON.parse(viewJson) as CertificateView, locale, scope, 1)
      .then(({ canvas }) => {
        if (cancelled) return;
        setSrc(canvas.toDataURL("image/jpeg", 0.9));
        canvas.width = 0;
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [viewJson, locale]);

  return (
    <div ref={boxRef} className={`relative aspect-[1754/1240] w-full overflow-hidden rounded-xl bg-[#FFFDF6] shadow-lg ring-1 ring-slate-200 ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={`${getDict(locale).cert.title} — ${view.code}`} className="h-full w-full object-contain" />
      ) : (
        <div className="grid h-full w-full place-items-center">
          {failed ? <span className="text-sm text-slate-500">{view.code}</span> : <Loader2 className="h-7 w-7 animate-spin text-teal-700" />}
        </div>
      )}
    </div>
  );
}

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

// PDF download: ek zaban ya teeno (ek file, 3 page). Admin bhi yahi istemal karta hai.
export function CertificateDownloads({ view, locale }: { view: CertificateView; locale: Locale }) {
  const t = getDict(locale).cert;
  const scopeRef = useRef<HTMLDivElement | null>(null);
  const [busy, setBusy] = useState<string>("");
  const [error, setError] = useState("");

  async function download(locales: Locale[], key: string) {
    if (!scopeRef.current || busy) return;
    setBusy(key);
    setError("");
    try {
      const blob = await buildCertificatePdf(view, locales, scopeRef.current);
      const suffix = locales.length === 1 ? locales[0].toUpperCase() : "UR-EN-AR";
      saveBlob(blob, `Kabiliq-Certificate-${view.code}-${suffix}.pdf`);
    } catch {
      setError(t.failed);
    } finally {
      setBusy("");
    }
  }

  return (
    <div ref={scopeRef} className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-3">
        {LOCALES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => download([item], item)}
            disabled={Boolean(busy)}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-teal-600 hover:bg-teal-50 disabled:opacity-60"
          >
            {busy === item ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4 text-teal-700" />}
            <span>PDF</span>
            <span lang={LOCALE_INFO[item].htmlLang} className="font-bold">
              {LOCALE_INFO[item].label}
            </span>
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => download([...LOCALES], "all")}
        disabled={Boolean(busy)}
        className="kq-btn-brand inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white"
      >
        {busy === "all" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileStack className="h-4 w-4" />}
        {t.downloadAll}
      </button>
      {busy && <p className="text-center text-xs text-slate-500">{t.preparing}</p>}
      {error && <p className="text-center text-sm text-red-600">{error}</p>}
    </div>
  );
}

// Dashboard: tasveer + verify link + download.
export default function CertificateCard({ view, locale }: { view: CertificateView; locale: Locale }) {
  const t = getDict(locale).cert;
  const common = getDict(locale).common;
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(view.verifyUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard band — link neeche nazar aata hai
    }
  }

  return (
    <div className="space-y-5">
      <CertificatePreview view={view} locale={locale} />
      {view.status === "revoked" && (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{t.revoked}</p>
      )}
      <div className="rounded-2xl border border-slate-200 bg-[#F7F9FC] p-4">
        <p className="flex items-center gap-2 text-xs font-bold text-slate-500">
          <ShieldCheck className="h-4 w-4 text-teal-700" /> {t.verifyLink}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <a
            href={view.verifyUrl}
            target="_blank"
            rel="noreferrer"
            dir="ltr"
            className="min-w-0 flex-1 truncate font-mono text-sm font-semibold text-teal-800 hover:underline"
          >
            {view.verifyUrl}
          </a>
          <button
            type="button"
            onClick={copy}
            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <Copy className="h-3.5 w-3.5" /> {copied ? common.copied : common.copy}
          </button>
        </div>
      </div>
      {view.status === "valid" && (
        <div>
          <h3 className="text-base font-bold text-slate-900">{t.downloadTitle}</h3>
          <p className="mb-3 text-sm text-slate-600">{t.downloadHint}</p>
          <CertificateDownloads view={view} locale={locale} />
        </div>
      )}
      {/* Sirf medical / sehat ke shobe ke certificate par. */}
      {view.medical && <p className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-6 text-amber-900">{t.disclaimer}</p>}
    </div>
  );
}
