import type { Metadata } from "next";
import { Fingerprint, QrCode, ShieldCheck } from "lucide-react";
import VerifyForm from "@/components/ai-test/portal/VerifyForm";
import { getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { portalMetadata } from "@/lib/ai-test/seo";

export const dynamic = "force-dynamic";

// Verify form: test domain par index hota hai (natije ke pages nahi).
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDict(locale);
  return portalMetadata({ locale, path: "/verify", title: t.seo.verifyTitle, description: t.seo.verifyDescription, index: true });
}

export default async function KabiliqVerifyPage() {
  const t = getDict(await getLocale());
  return (
    <>
      <section className="relative isolate overflow-hidden bg-[#0B1F3A] px-4 pb-32 pt-14 text-center text-white sm:pt-20">
        <div
          className="absolute inset-0 -z-10"
          style={{ backgroundImage: "radial-gradient(48rem 30rem at 50% -20%, rgba(20,184,166,.30), transparent 65%)" }}
          aria-hidden
        />
        <div className="kq-pattern absolute inset-0 -z-10 opacity-[0.06]" aria-hidden />
        <span className="kq-rise mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15">
          <ShieldCheck className="h-8 w-8 text-teal-300" />
        </span>
        <h1 className="kq-display kq-h2 kq-rise kq-delay-1 mx-auto mt-6 max-w-2xl text-white">{t.verify.title}</h1>
        <p className="kq-lead kq-rise kq-delay-2 mx-auto mt-3 max-w-xl text-slate-300">{t.verify.subtitle}</p>
      </section>
      <div className="relative z-10 mx-auto -mt-20 w-full max-w-2xl px-4 pb-20">
        <div className="kq-rise kq-delay-3 rounded-3xl bg-white p-6 shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5 sm:p-9">
          <VerifyForm />
          <ul className="mt-7 grid gap-3 border-t border-slate-100 pt-6 text-sm text-slate-600 sm:grid-cols-2">
            {[
              { Icon: Fingerprint, text: t.landing.certPoints[0] },
              { Icon: QrCode, text: t.landing.certPoints[3] },
            ].map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
