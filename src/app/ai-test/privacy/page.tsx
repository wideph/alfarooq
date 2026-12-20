import type { Metadata } from "next";
import { Mail, ShieldCheck } from "lucide-react";
import { PageHero } from "@/components/ai-test/portal/marketing";
import { LOCALE_INFO, formatDate, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getPortalBase, getPortalRawBase, portalPath } from "@/lib/ai-test/portal-server";
import { analyticsId, breadcrumbLd, getSeoContext, jsonLd, portalMetadata } from "@/lib/ai-test/seo";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";

export const dynamic = "force-dynamic";

// Is page ka matn sirf wahi batata hai jo system waqai karta hai (recording natije
// ke baad delete, verify page par kya dikhta hai, kaun si cookies). Matn badlein to
// ye tareekh bhi badlein.
const UPDATED_AT = "2026-12-20T00:00:00+05:00";
// "Cookies" wala hissa (dictionary ke `privacy.sections` mein 4th) — is ke aakhir mein Analytics ka jumla judta hai.
const COOKIES_SECTION = 3;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDict(locale);
  return portalMetadata({ locale, path: "/privacy", title: t.privacy.title, description: t.seo.privacyDescription, index: true });
}

export default async function KabiliqPrivacyPage() {
  const [base, rawBase, locale] = await Promise.all([getPortalBase(), getPortalRawBase(), getLocale()]);
  const t = getDict(locale);
  const rtl = LOCALE_INFO[locale].dir === "rtl";
  let email = "";
  try {
    email = (await getResolvedAiTestSettings()).resetEmail;
  } catch {
    email = "";
  }
  // Google Analytics chalu ho (Vercel env) to page khud bata deta hai.
  const cookieNote = analyticsId(rawBase) ? t.privacy.analytics : t.privacy.noTracking;
  const seo = await getSeoContext();
  const crumbs = breadcrumbLd(seo, locale, [
    { name: t.nav.home, path: "/" },
    { name: t.privacy.title, path: "/privacy" },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(crumbs) }} />
      <PageHero
        rtl={rtl}
        home={{ href: portalPath(base, "/"), label: t.nav.home }}
        eyebrow={t.footer.information}
        title={t.privacy.title}
        subtitle={t.privacy.intro}
        current={t.footer.privacy}
      >
        <p className="mt-4 text-xs text-slate-500">{t.privacy.updated(formatDate(UPDATED_AT, locale))}</p>
      </PageHero>

      <div className="mx-auto w-full max-w-3xl space-y-4 px-5 py-12 sm:px-8 sm:py-16">
        {t.privacy.sections.map((section, index) => (
          <section key={section.title} className="kq-reveal kq-shadow rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-7">
            <h2 className="kq-display kq-h3 flex items-center gap-3 text-[#0B1F3A]">
              <span className="kq-num grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#0B1F3A] text-sm font-bold text-teal-200" dir="ltr">
                {index + 1}
              </span>
              {section.title}
            </h2>
            <p className="kq-prose mt-3 text-slate-700">
              {section.body}
              {index === COOKIES_SECTION ? ` ${cookieNote}` : ""}
            </p>
          </section>
        ))}
        {email && (
          <section className="kq-reveal flex flex-col gap-4 rounded-3xl bg-[#0B1F3A] p-6 text-white sm:flex-row sm:items-center sm:p-7">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10">
              <ShieldCheck className="h-6 w-6 text-teal-300" />
            </span>
            <div className="min-w-0">
              <h2 className="kq-display kq-h3 text-white">{t.privacy.contactTitle}</h2>
              <p className="kq-prose mt-1 text-slate-300">{t.privacy.contactBody}</p>
              <a href={`mailto:${email}`} className="mt-2 inline-flex items-center gap-2 break-all font-semibold text-teal-200 hover:text-white" dir="ltr">
                <Mail className="h-4 w-4 shrink-0" /> {email}
              </a>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
