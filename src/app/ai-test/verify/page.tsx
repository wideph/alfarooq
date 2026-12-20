import type { Metadata } from "next";
import { FileText, ScanLine, ShieldCheck } from "lucide-react";
import VerifyForm from "@/components/ai-test/portal/VerifyForm";
import { MoreLink } from "@/components/ai-test/portal/marketing";
import { LOCALE_INFO, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { breadcrumbLd, getSeoContext, jsonLd, portalMetadata } from "@/lib/ai-test/seo";

export const dynamic = "force-dynamic";

// Verify form: test domain par index hota hai (natije ke pages nahi).
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDict(locale);
  return portalMetadata({
    locale,
    path: "/verify",
    title: t.seo.verifyTitle,
    description: t.seo.verifyDescription,
    index: true,
    absoluteTitle: true,
  });
}

const STEP_ICONS = [ScanLine, FileText, ShieldCheck];

export default async function KabiliqVerifyPage() {
  const [base, locale] = await Promise.all([getPortalBase(), getLocale()]);
  const t = getDict(locale);
  const rtl = LOCALE_INFO[locale].dir === "rtl";
  const seo = await getSeoContext();
  const crumbs = breadcrumbLd(seo, locale, [
    { name: t.nav.home, path: "/" },
    { name: t.verify.title, path: "/verify" },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(crumbs) }} />
      <section className="relative isolate overflow-hidden bg-[#FAFCFD]">
        <div
          className="absolute inset-0 -z-10"
          style={{
            backgroundImage:
              "radial-gradient(46rem 28rem at 50% -18%, rgba(20,184,166,.22), transparent 64%), radial-gradient(30rem 20rem at 0% 110%, rgba(224,168,46,.12), transparent 60%), radial-gradient(30rem 20rem at 100% 110%, rgba(56,189,248,.10), transparent 60%)",
          }}
          aria-hidden
        />
        <div className="kq-pattern-ink absolute inset-0 -z-10 opacity-[0.035]" aria-hidden />
        <div className="mx-auto w-full max-w-3xl px-5 pb-16 pt-12 text-center sm:px-8 sm:pb-24 sm:pt-16">
          <span className="kq-rise mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-[#0B1F3A] text-teal-300 shadow-xl shadow-slate-900/20">
            <ShieldCheck className="h-8 w-8" />
          </span>
          <h1 className="kq-display kq-hpage kq-rise kq-delay-1 mt-6 text-[#0B1F3A]">{t.verify.title}</h1>
          <p className="kq-lead kq-rise kq-delay-2 mx-auto mt-3 max-w-xl text-slate-600">{t.verify.subtitle}</p>

          <div className="kq-rise kq-delay-3 kq-shadow-lg mt-9 rounded-3xl border border-slate-200/80 bg-white p-5 text-start sm:p-8">
            <VerifyForm />
          </div>

          <ol className="mt-6 grid gap-3 text-start sm:grid-cols-3">
            {t.pages.certificate.verifySteps.map((step, index) => {
              const Icon = STEP_ICONS[index] || ShieldCheck;
              return (
                <li key={step.title} className="kq-reveal rounded-3xl border border-slate-200/80 bg-white/80 p-4">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-600/10">
                      <Icon className="h-4 w-4" />
                    </span>
                    <h2 className="text-sm font-bold text-[#0B1F3A]">{step.title}</h2>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{step.body}</p>
                </li>
              );
            })}
          </ol>
          <div className="mt-8">
            <MoreLink href={portalPath(base, "/certificate")} rtl={rtl}>
              {t.landing.certMore}
            </MoreLink>
          </div>
        </div>
      </section>
    </>
  );
}
