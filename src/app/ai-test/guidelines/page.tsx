import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BadgeCheck, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import { IdCallout, NeedList, OutlinePromise, PageHero } from "@/components/ai-test/portal/marketing";
import { onDarkPrimaryLinkClass, onDarkSecondaryLinkClass } from "@/components/ai-test/portal/styles";
import { hasArabicScript, pickName, pickText } from "@/lib/ai-test/content";
import { LOCALE_INFO, getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { outlinePath } from "@/lib/ai-test/locale-path";
import { technologyOutlineKey } from "@/lib/ai-test/outlines";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { breadcrumbLd, getSeoContext, jsonLd, portalMetadata } from "@/lib/ai-test/seo";
import { getCurrentStudent } from "@/lib/ai-test/session";

export const dynamic = "force-dynamic";

// Hidayat: registration se pehle ka page (admin ki likhi hidayat + shanakhti card + test ke din ki zarooriyat).
// "?trade=<id>": visitor ne home / programs par apna shoba chuna tha — yahan dikhta hai aur register tak saath jata hai.
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDict(locale);
  return portalMetadata({ locale, path: "/guidelines", title: t.seo.guidelinesTitle, description: t.seo.guidelinesDescription, index: true });
}

export default async function KabiliqGuidelinesPage({ searchParams }: { searchParams: Promise<{ trade?: string | string[] }> }) {
  const [base, locale, query] = await Promise.all([getPortalBase(), getLocale(), searchParams]);
  const t = getDict(locale);
  const l = t.landing;
  const rtl = LOCALE_INFO[locale].dir === "rtl";
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  const to = (path: string) => portalPath(base, path);
  const tradeId = (Array.isArray(query.trade) ? query.trade[0] : query.trade || "").slice(0, 60);

  let instructions: Array<{ id: string; text: string }> = [];
  let loggedIn = false;
  let chosen: { id: string; name: string; program: string; outline: string | null } | null = null;
  try {
    const [rows, student, trade] = await Promise.all([
      prisma.aiTestInstruction.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true, text: true, i18n: true },
      }),
      getCurrentStudent(),
      tradeId
        ? prisma.aiTestTechnology.findFirst({
            where: { id: tradeId, isActive: true, diplomaType: { isActive: true } },
            select: { id: true, name: true, i18n: true, diplomaType: { select: { name: true, i18n: true } } },
          })
        : null,
    ]);
    instructions = rows.map((row) => ({ id: row.id, text: pickText(row.text, row.i18n, locale, "text") }));
    loggedIn = Boolean(student);
    if (trade) {
      chosen = {
        id: trade.id,
        name: pickName(trade.name, trade.i18n, locale),
        program: pickName(trade.diplomaType.name, trade.diplomaType.i18n, locale),
        outline: technologyOutlineKey(trade),
      };
    }
  } catch {
    return <SetupMissing />;
  }

  const registerHref = chosen ? `${to("/register")}?trade=${encodeURIComponent(chosen.id)}` : to("/register");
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
      >
        {chosen && !loggedIn && (
          <p className="kq-rise kq-delay-3 mt-5 inline-flex max-w-full flex-wrap items-center gap-x-2.5 gap-y-1 rounded-2xl border border-[#E3B755]/40 bg-white/[0.06] px-4 py-2.5 text-sm text-slate-200">
            <BadgeCheck className="h-5 w-5 shrink-0 text-[#E3B755]" />
            <span className="text-slate-400">{t.finder.chosen}:</span>
            <b className="font-bold text-white">{chosen.name}</b>
            <span className="text-slate-400">— {chosen.program}</span>
            <Link href={to("/programs")} className="ms-1 font-semibold text-[#F3DC96] underline-offset-4 hover:underline">
              {t.finder.change}
            </Link>
          </p>
        )}
      </PageHero>
      <div className="mx-auto w-full max-w-3xl space-y-4 px-5 py-10 sm:px-8 sm:py-14">
        <IdCallout title={l.idTitle} body={l.idBody} />
        <NeedList title={l.needTitle} items={l.need} narrow />
        <OutlinePromise
          title={t.outline.alwaysTitle}
          body={t.outline.indexSubtitle}
          points={t.outline.points}
          rtl={rtl}
          link={
            chosen?.outline
              ? { href: to(outlinePath(chosen.outline)), label: `${t.outline.seeOutline} — ${chosen.name}` }
              : { href: to("/outline"), label: t.outline.allOutlines }
          }
        />

        <section aria-labelledby="kq-rules" className="pt-4">
          <h2 id="kq-rules" className="kq-display kq-h3 text-[#0B1F3A]">
            {t.pages.guidelines.rulesTitle}
          </h2>
          {instructions.length > 0 ? (
            <ol className="mt-4 space-y-2.5">
              {instructions.map((item, index) => (
                <li key={item.id} className="kq-reveal flex gap-4 rounded-2xl border border-[#E4DDCC] bg-white p-4 sm:p-5">
                  <span className="kq-num w-8 shrink-0 text-center text-[2rem] leading-none text-[#0B1F3A]" dir="ltr">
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
            <p className="mt-4 rounded-2xl border border-dashed border-[#D8D0BC] bg-white p-6 text-center text-slate-500">{t.home.guidelinesEmpty}</p>
          )}
        </section>

        <div className="kq-ink kq-reveal overflow-hidden rounded-2xl p-6 ring-1 ring-[#E3B755]/35 sm:p-8">
          <p className="flex items-start gap-3 text-sm leading-7 text-slate-200 sm:text-base">
            <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#E3B755]" />
            {t.pages.guidelines.confirmNote}
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            {loggedIn ? (
              <Link href={to("/dashboard")} className={onDarkPrimaryLinkClass}>
                {t.home.goAccount} <Arrow className="h-5 w-5" />
              </Link>
            ) : (
              <>
                <Link href={registerHref} className={onDarkPrimaryLinkClass}>
                  {t.home.readAndContinue} <Arrow className="h-5 w-5" />
                </Link>
                <Link href={to("/login")} className={onDarkSecondaryLinkClass}>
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
