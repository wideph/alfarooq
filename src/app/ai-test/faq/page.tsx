import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { CtaBand, FaqList, PageHero } from "@/components/ai-test/portal/marketing";
import { LOCALE_INFO, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { breadcrumbLd, getSeoContext, jsonLd, portalMetadata } from "@/lib/ai-test/seo";
import { getCurrentStudent } from "@/lib/ai-test/session";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";

export const dynamic = "force-dynamic";

// Tamam sawal o jawab (home par sirf chand) + FAQPage structured data.
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDict(locale);
  return portalMetadata({ locale, path: "/faq", title: t.seo.faqTitle, description: t.seo.faqDescription, index: true, absoluteTitle: true });
}

export default async function KabiliqFaqPage() {
  const [base, locale] = await Promise.all([getPortalBase(), getLocale()]);
  const t = getDict(locale);
  const l = t.landing;
  const rtl = LOCALE_INFO[locale].dir === "rtl";
  const to = (path: string) => portalPath(base, path);

  let email = "";
  let loggedIn = false;
  try {
    const [settings, student] = await Promise.all([getResolvedAiTestSettings(), getCurrentStudent()]);
    email = settings.resetEmail;
    loggedIn = Boolean(student);
  } catch {
    // Database tayyar na ho to bhi sawal o jawab dikhein.
  }

  const seo = await getSeoContext();
  const structuredData = [
    breadcrumbLd(seo, locale, [
      { name: t.nav.home, path: "/" },
      { name: l.faqTitle, path: "/faq" },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: LOCALE_INFO[locale].htmlLang,
      mainEntity: l.faq.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />
      <PageHero
        rtl={rtl}
        home={{ href: to("/"), label: t.nav.home }}
        eyebrow={t.pages.faq.eyebrow}
        title={l.faqTitle}
        subtitle={t.pages.faq.subtitle}
        current={t.nav.faq}
      />
      <div className="mx-auto w-full max-w-3xl space-y-5 px-5 py-10 sm:px-8 sm:py-14">
        <FaqList items={l.faq} />
        {email && (
          <section className="kq-ink kq-reveal flex flex-col gap-4 overflow-hidden rounded-2xl p-6 ring-1 ring-[#E3B755]/35 sm:flex-row sm:items-center sm:p-7">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#E3B755]/15">
              <Mail className="h-6 w-6 text-[#F3DC96]" />
            </span>
            <div className="min-w-0">
              <h2 className="kq-display kq-h3 text-white">{t.pages.faq.contactTitle}</h2>
              <p className="kq-prose mt-1 text-slate-300">{t.pages.faq.contactBody}</p>
              <a href={`mailto:${email}`} className="mt-2 inline-flex items-center gap-2 break-all font-semibold text-[#F3DC96] hover:text-white" dir="ltr">
                {email}
              </a>
            </div>
          </section>
        )}
      </div>
      <CtaBand
        rtl={rtl}
        background="kq-paper"
        title={l.finalTitle}
        body={l.finalBody}
        primary={loggedIn ? { href: to("/dashboard"), label: t.home.goAccount } : { href: to("/guidelines"), label: t.home.start }}
        secondary={{ href: to("/verify"), label: t.home.verifyCta }}
      />
    </>
  );
}
