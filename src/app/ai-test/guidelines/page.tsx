import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import { IdCallout, NeedList, PageHero } from "@/components/ai-test/portal/marketing";
import { onDarkPrimaryLinkClass, onDarkSecondaryLinkClass } from "@/components/ai-test/portal/styles";
import { hasArabicScript, pickText } from "@/lib/ai-test/content";
import { LOCALE_INFO, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { breadcrumbLd, getSeoContext, jsonLd, portalMetadata } from "@/lib/ai-test/seo";
import { getCurrentStudent } from "@/lib/ai-test/session";

export const dynamic = "force-dynamic";

// Hidayat: registration se pehle ka page (admin ki likhi hidayat + shanakhti card + test ke din ki zarooriyat).
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDict(locale);
  return portalMetadata({ locale, path: "/guidelines", title: t.seo.guidelinesTitle, description: t.seo.guidelinesDescription, index: true });
}

export default async function KabiliqGuidelinesPage() {
  const [base, locale] = await Promise.all([getPortalBase(), getLocale()]);
  const t = getDict(locale);
  const l = t.landing;
  const rtl = LOCALE_INFO[locale].dir === "rtl";
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  const to = (path: string) => portalPath(base, path);

  let instructions: Array<{ id: string; text: string }> = [];
  let loggedIn = false;
  try {
    const [rows, student] = await Promise.all([
      prisma.aiTestInstruction.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true, text: true, i18n: true },
      }),
      getCurrentStudent(),
    ]);
    instructions = rows.map((row) => ({ id: row.id, text: pickText(row.text, row.i18n, locale, "text") }));
    loggedIn = Boolean(student);
  } catch {
    return <SetupMissing />;
  }

  const seo = await getSeoContext();
  const crumbs = breadcrumbLd(seo, locale, [
    { name: t.nav.home, path: "/" },
    { name: t.footer.guidelines, path: "/guidelines" },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(crumbs) }} />
      <PageHero
        rtl={rtl}
        home={{ href: to("/"), label: t.nav.home }}
        eyebrow={l.guidelinesEyebrow}
        title={t.home.guidelinesTitle}
        subtitle={t.home.guidelinesNote}
        current={t.footer.guidelines}
      />
      <div className="mx-auto w-full max-w-3xl space-y-5 px-5 py-12 sm:px-8 sm:py-16">
        <IdCallout title={l.idTitle} body={l.idBody} />
        <NeedList title={l.needTitle} items={l.need} narrow />

        <section aria-labelledby="kq-rules" className="pt-4">
          <h2 id="kq-rules" className="kq-display kq-h3 text-[#0B1F3A]">
            {t.pages.guidelines.rulesTitle}
          </h2>
          {instructions.length > 0 ? (
            <ol className="mt-4 space-y-3">
              {instructions.map((item, index) => (
                <li key={item.id} className="kq-reveal kq-shadow flex gap-4 rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5">
                  <span className="kq-num grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0B1F3A] text-base font-bold text-teal-200" dir="ltr">
                    {index + 1}
                  </span>
                  {/* dir="auto" nahi: "Kabiliq ..." se shuru hone wali Urdu hidayat ulti simt le leti. */}
                  <p dir={hasArabicScript(item.text) ? "rtl" : "ltr"} className="kq-prose whitespace-pre-line text-start text-slate-800">
                    {item.text}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-center text-slate-500">{t.home.guidelinesEmpty}</p>
          )}
        </section>

        <div className="kq-reveal rounded-3xl bg-[#0B1F3A] p-6 text-white sm:p-8">
          <p className="flex items-start gap-3 text-sm leading-7 text-slate-200 sm:text-base">
            <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-teal-300" />
            {t.pages.guidelines.confirmNote}
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            {loggedIn ? (
              <Link
                href={to("/dashboard")}
                className={onDarkPrimaryLinkClass}
              >
                {t.home.goAccount} <Arrow className="h-5 w-5" />
              </Link>
            ) : (
              <>
                <Link
                  href={to("/register")}
                  className={onDarkPrimaryLinkClass}
                >
                  {t.home.readAndContinue} <Arrow className="h-5 w-5" />
                </Link>
                <Link
                  href={to("/login")}
                  className={onDarkSecondaryLinkClass}
                >
                  {t.home.haveAccount}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
