import type { Metadata } from "next";
import { Scale, SearchX, ShieldX } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { CertificatePreview } from "@/components/ai-test/certificate/CertificateCard";
import VerifyForm from "@/components/ai-test/portal/VerifyForm";
import { Rosette, Seal } from "@/components/ai-test/portal/guilloche";
import { certificateView } from "@/lib/ai-test/certificates";
import { normalizeCertificateCode } from "@/lib/ai-test/certificate-code";
import { LOCALE_INFO, formatDate, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getPublicPortalUrl } from "@/lib/ai-test/portal-server";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = getDict(await getLocale());
  // Natije mein zaati maloomat — index nahi.
  return { title: t.verify.title, robots: { index: false, follow: false } };
}

export default async function KabiliqVerifyResultPage({ params }: { params: Promise<{ code: string }> }) {
  const locale = await getLocale();
  const t = getDict(locale);
  const raw = decodeURIComponent((await params).code || "");
  const code = normalizeCertificateCode(raw);

  let view = null;
  try {
    const row = code ? await prisma.aiTestCertificate.findUnique({ where: { code } }) : null;
    if (row) {
      const settings = await getResolvedAiTestSettings();
      view = certificateView(row, await getPublicPortalUrl(settings.testDomain));
    }
  } catch {
    view = null;
  }

  const rtl = LOCALE_INFO[locale].dir === "rtl";
  const holder = view ? (rtl && view.holderNameNative ? `${view.holderName} · ${view.holderNameNative}` : view.holderName) : "";
  const father = view ? (rtl && view.fatherNameNative ? `${view.fatherName} · ${view.fatherNameNative}` : view.fatherName) : "";
  const valid = view?.status === "valid";

  return (
    <div className="mx-auto w-full max-w-[78rem] px-5 py-8 sm:px-8 sm:py-12">
      {!view ? (
        <div className="kq-rise kq-shadow kq-marks relative mx-auto max-w-2xl rounded-2xl border border-[#E4DDCC] bg-white p-6 sm:p-10">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-amber-50 ring-1 ring-amber-500/20">
            <SearchX className="h-7 w-7 text-amber-600" />
          </span>
          <h1 className="kq-display mt-5 text-2xl text-[#0B1F3A]">{t.verify.notFoundTitle}</h1>
          <p className="mt-2 text-sm leading-7 text-slate-600">{code ? t.verify.notFoundBody : t.verify.invalidFormat}</p>
          {raw && (
            <p className="mt-3 inline-block max-w-full break-all rounded-lg bg-slate-100 px-3 py-1 font-mono text-sm text-slate-700" dir="ltr">
              {raw.slice(0, 40)}
            </p>
          )}
          <div className="mt-8 border-t border-[#EEE8DA] pt-6">
            <VerifyForm />
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.35fr]">
          <div className="space-y-5">
            {/* Natija: sab se upar, sab se numayan. */}
            <div
              className={`kq-rise relative isolate overflow-hidden rounded-2xl p-6 text-white shadow-xl sm:p-7 ${
                valid ? "bg-gradient-to-br from-[#0B7A69] to-[#064A45] shadow-emerald-900/25 ring-1 ring-[#E3B755]/40" : "bg-gradient-to-br from-red-700 to-rose-900 shadow-red-900/25"
              }`}
            >
              <Rosette small className="kq-spin-slow pointer-events-none absolute -end-20 -top-24 -z-10 w-72 text-white opacity-[0.16]" />
              <div className="flex items-start gap-4">
                {valid ? (
                  <Seal className="kq-stamp w-16 shrink-0 drop-shadow-[0_8px_14px_rgba(0,0,0,.4)]" />
                ) : (
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/25">
                    <ShieldX className="h-8 w-8" />
                  </span>
                )}
                <div className="min-w-0">
                  <h1 className="kq-display text-2xl text-white sm:text-[1.75rem]">{valid ? t.verify.validTitle : t.verify.revokedTitle}</h1>
                  <p className="mt-1 text-sm leading-7 text-white/90">{valid ? t.verify.validBody : t.verify.revokedBody}</p>
                </div>
              </div>
              <p className="kq-mono mt-5 inline-flex max-w-full rounded-full bg-black/25 px-4 py-1.5 text-sm font-medium tracking-wider text-white" dir="ltr">
                {view.code}
              </p>
            </div>

            <div className="kq-rise kq-delay-1 kq-shadow rounded-2xl border border-[#E4DDCC] bg-white p-6">
              <dl className="divide-y divide-[#EEE8DA]">
                {(
                  [
                    [t.verify.holder, holder, "auto"],
                    [t.verify.father, father, "auto"],
                    [t.verify.trade, view.texts[locale].technology, "auto"],
                    [t.verify.program, view.texts[locale].diploma, "auto"],
                    [t.verify.level, view.texts[locale].level, "auto"],
                    [t.verify.issued, formatDate(view.issuedAt, locale), "auto"],
                    [t.verify.number, view.code, "ltr"],
                  ] as Array<[string, string, "ltr" | "auto"]>
                )
                  .filter(([, value]) => value)
                  .map(([label, value, dir]) => (
                    <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 first:pt-0">
                      <dt className="text-sm text-slate-500">{label}</dt>
                      <dd dir={dir} className={`text-sm font-bold text-slate-900 ${dir === "ltr" ? "kq-mono font-medium tracking-wide" : ""}`}>
                        {value}
                      </dd>
                    </div>
                  ))}
              </dl>
              {/* Sirf medical / sehat ke shobe ke certificate par. */}
              {view.medical && (
                <p className="mt-4 flex gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-6 text-amber-900">
                  <Scale className="mt-0.5 h-4 w-4 shrink-0" />
                  {t.cert.disclaimer}
                </p>
              )}
              <p className="mt-4 text-xs text-slate-400">{t.verify.checkedAt(formatDate(new Date(), locale))}</p>
            </div>
          </div>

          <div className="space-y-5">
            <div className="kq-rise kq-delay-2">
              <CertificatePreview view={view} locale={locale} className="kq-shadow-lg" />
            </div>
            <div className="kq-shadow rounded-2xl border border-[#E4DDCC] bg-white p-6">
              <p className="mb-4 text-sm font-bold text-slate-800">{t.verify.another}</p>
              <VerifyForm />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
