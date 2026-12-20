import type { Metadata } from "next";
import { BadgeCheck, SearchX, ShieldX } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { CertificatePreview } from "@/components/ai-test/certificate/CertificateCard";
import VerifyForm from "@/components/ai-test/portal/VerifyForm";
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

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-14">
      {!view ? (
        <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-amber-50">
            <SearchX className="h-7 w-7 text-amber-600" />
          </span>
          <h1 className="kq-display mt-5 text-2xl text-slate-900">{t.verify.notFoundTitle}</h1>
          <p className="mt-2 text-sm leading-7 text-slate-600">{code ? t.verify.notFoundBody : t.verify.invalidFormat}</p>
          {raw && (
            <p className="mt-3 inline-block rounded-lg bg-slate-100 px-3 py-1 font-mono text-sm text-slate-700" dir="ltr">
              {raw.slice(0, 40)}
            </p>
          )}
          <div className="mt-8 border-t border-slate-100 pt-6">
            <VerifyForm />
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.35fr]">
          <div className="space-y-5">
            <div
              className={`rounded-3xl border p-6 shadow-sm ${
                view.status === "valid" ? "border-emerald-200 bg-emerald-50" : "border-red-200 bg-red-50"
              }`}
            >
              <div className="flex items-start gap-4">
                <span
                  className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${
                    view.status === "valid" ? "bg-emerald-600 text-white" : "bg-red-600 text-white"
                  }`}
                >
                  {view.status === "valid" ? <BadgeCheck className="h-8 w-8" /> : <ShieldX className="h-8 w-8" />}
                </span>
                <div>
                  <h1 className={`kq-display text-2xl ${view.status === "valid" ? "text-emerald-900" : "text-red-900"}`}>
                    {view.status === "valid" ? t.verify.validTitle : t.verify.revokedTitle}
                  </h1>
                  <p className={`mt-1 text-sm leading-7 ${view.status === "valid" ? "text-emerald-800" : "text-red-800"}`}>
                    {view.status === "valid" ? t.verify.validBody : t.verify.revokedBody}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <dl className="divide-y divide-slate-100">
                {(
                  [
                    [t.verify.number, view.code, "ltr"],
                    [t.verify.holder, holder, "auto"],
                    [t.verify.father, father, "auto"],
                    [t.verify.trade, view.texts[locale].technology, "auto"],
                    [t.verify.program, view.texts[locale].diploma, "auto"],
                    [t.verify.level, view.texts[locale].level, "auto"],
                    [t.verify.issued, formatDate(view.issuedAt, locale), "auto"],
                  ] as Array<[string, string, "ltr" | "auto"]>
                )
                  .filter(([, value]) => value)
                  .map(([label, value, dir]) => (
                    <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                      <dt className="text-sm text-slate-500">{label}</dt>
                      <dd dir={dir} className={`text-sm font-bold text-slate-900 ${dir === "ltr" ? "font-mono tracking-wide" : ""}`}>
                        {value}
                      </dd>
                    </div>
                  ))}
              </dl>
              <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-900">{t.cert.disclaimer}</p>
              <p className="mt-3 text-xs text-slate-400">{t.verify.checkedAt(formatDate(new Date(), locale))}</p>
            </div>
          </div>

          <div className="space-y-5">
            <CertificatePreview view={view} locale={locale} />
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="mb-4 text-sm font-bold text-slate-800">{t.verify.another}</p>
              <VerifyForm />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
