import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import VerifyForm from "@/components/ai-test/portal/VerifyForm";
import { getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = getDict(await getLocale());
  // Verify form index ho sakta hai (middleware test domain par /verify ko noindex nahi karta).
  return { title: t.verify.title, description: t.verify.subtitle, robots: { index: true, follow: false } };
}

export default async function KabiliqVerifyPage() {
  const t = getDict(await getLocale());
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:py-16">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-teal-50">
          <ShieldCheck className="h-7 w-7 text-teal-700" />
        </span>
        <h1 className="kq-display mt-5 text-2xl text-slate-900 sm:text-3xl">{t.verify.title}</h1>
        <p className="mt-2 mb-7 text-sm leading-7 text-slate-600 sm:text-base">{t.verify.subtitle}</p>
        <VerifyForm />
      </div>
    </div>
  );
}
