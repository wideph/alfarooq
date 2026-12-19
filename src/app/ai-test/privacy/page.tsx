import type { Metadata } from "next";
import { Mail, ShieldCheck } from "lucide-react";
import { formatDate, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { portalMetadata } from "@/lib/ai-test/seo";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";

export const dynamic = "force-dynamic";

// Is page ka matn sirf wahi batata hai jo system waqai karta hai (recording natije
// ke baad delete, verify page par kya dikhta hai, kaun si cookies). Matn badlein to
// ye tareekh bhi badlein.
const UPDATED_AT = "2026-12-21T00:00:00+05:00";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDict(locale);
  return portalMetadata({ locale, path: "/privacy", title: t.privacy.title, description: t.seo.privacyDescription, index: true });
}

export default async function KabiliqPrivacyPage() {
  const locale = await getLocale();
  const t = getDict(locale);
  let email = "";
  try {
    email = (await getResolvedAiTestSettings()).resetEmail;
  } catch {
    email = "";
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-20">
      <p className="kq-eyebrow text-teal-700">{t.footer.information}</p>
      <h1 className="kq-display kq-h2 mt-3 text-[#0B1F3A]">{t.privacy.title}</h1>
      <p className="kq-lead mt-3 text-slate-600">{t.privacy.intro}</p>
      <p className="mt-3 text-xs text-slate-500">{t.privacy.updated(formatDate(UPDATED_AT, locale))}</p>

      <div className="mt-10 space-y-4">
        {t.privacy.sections.map((section, index) => (
          <section key={section.title} className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
            <h2 className="kq-display kq-h3 flex items-center gap-3 text-[#0B1F3A]">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#0B1F3A] font-[family-name:var(--font-inter)] text-sm font-bold text-teal-200" dir="ltr">
                {index + 1}
              </span>
              {section.title}
            </h2>
            <p className="kq-prose mt-3 text-slate-700">{section.body}</p>
          </section>
        ))}
        {email && (
          <section className="flex flex-col gap-4 rounded-3xl bg-[#0B1F3A] p-6 text-white sm:flex-row sm:items-center sm:p-7">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10">
              <ShieldCheck className="h-6 w-6 text-teal-300" />
            </span>
            <div>
              <h2 className="kq-display kq-h3 text-white">{t.privacy.contactTitle}</h2>
              <p className="kq-prose mt-1 text-slate-300">{t.privacy.contactBody}</p>
              <a href={`mailto:${email}`} className="mt-2 inline-flex items-center gap-2 font-semibold text-teal-200 hover:text-white" dir="ltr">
                <Mail className="h-4 w-4" /> {email}
              </a>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
