import type { Metadata } from "next";
import { FileText, ScanLine, ShieldCheck } from "lucide-react";
import VerifyForm from "@/components/ai-test/portal/VerifyForm";
import { Rosette, Seal } from "@/components/ai-test/portal/guilloche";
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
      {/* Gehra sar: mohr + unwan; form ka card is ke kinare par "latka" hua. */}
      <section className="kq-ink">
        <div className="pointer-events-none absolute inset-0 -z-10 grid place-items-center overflow-hidden" aria-hidden>
          <Rosette className="kq-spin-slow w-[52rem] max-w-none shrink-0 text-[#E3B755] opacity-[0.16]" />
        </div>
        <div className="mx-auto w-full max-w-3xl px-5 pb-24 pt-8 text-center sm:px-8 sm:pb-28 sm:pt-10">
          <div className="kq-stamp mx-auto w-[4.75rem]">
            <Seal className="w-full drop-shadow-[0_10px_18px_rgba(0,0,0,.5)]" />
          </div>
          <h1 className="kq-display kq-hpage kq-rise kq-delay-1 mt-4 text-white">{t.verify.title}</h1>
          <p className="kq-lead kq-rise kq-delay-2 mx-auto mt-2 max-w-xl text-slate-300">{t.verify.subtitle}</p>
        </div>
      </section>
      <section className="kq-paper">
        <div className="mx-auto w-full max-w-3xl px-5 pb-14 sm:px-8 sm:pb-16">
          <div className="kq-rise kq-delay-3 kq-shadow-lg kq-marks relative z-10 -mt-16 rounded-2xl border border-[#E4DDCC] bg-white p-5 sm:-mt-20 sm:p-8">
            <VerifyForm />
          </div>
          <ol className="mt-5 grid gap-3 sm:grid-cols-3">
            {t.pages.certificate.verifySteps.map((step, index) => {
              const Icon = STEP_ICONS[index] || ShieldCheck;
              return (
                <li key={step.title} className="kq-reveal rounded-2xl border border-[#E4DDCC] bg-white p-4">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0B1F3A] text-[#E3B755]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <h2 className="text-sm font-bold text-[#0B1F3A]">{step.title}</h2>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{step.body}</p>
                </li>
              );
            })}
          </ol>
          <div className="mt-7 text-center">
            <MoreLink href={portalPath(base, "/certificate")} rtl={rtl}>
              {t.landing.certMore}
            </MoreLink>
          </div>
        </div>
      </section>
    </>
  );
}
