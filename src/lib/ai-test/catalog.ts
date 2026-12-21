import { prisma } from "@/lib/prisma";
import { pickGroup, pickName, readI18n, readProgramField, type ProgramField } from "@/lib/ai-test/content";
import type { CertificateView } from "@/lib/ai-test/certificates";
import { LOCALES, getDict, type Locale } from "@/lib/ai-test/i18n";
import { levelNames, type LevelConfig } from "@/lib/ai-test/levels";
import { technologyOutlineKey } from "@/lib/ai-test/outlines";

// Student ko dikhne wale programs (diploma types) aur un ke shobe — home, /programs,
// /certificate (namoona) aur register teeno yahin se.

// outline: course outline page ki key ("/outline/<key>"); outline na ho to null.
export type TradeView = { id: string; name: string; outline: string | null };
// Board ki zeli taqseem (misal DAE → "Civil and Construction"); group na ho to naam "".
export type ProgramGroup = { name: string; trades: TradeView[] };
export type ProgramView = {
  id: string;
  name: string;
  // English naam (nishan chunne ke liye — portal/marketing.tsx programIcon).
  en: string;
  field: ProgramField;
  trades: string[];
  groups: ProgramGroup[];
};

// Chalu diploma jin mein kam az kam ek chalu technology ho.
export async function getActiveDiplomas() {
  const rows = await prisma.aiTestDiplomaType.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      i18n: true,
      technologies: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true, name: true, i18n: true },
      },
    },
  });
  return rows.filter((item) => item.technologies.length > 0);
}

export type ActiveDiploma = Awaited<ReturnType<typeof getActiveDiplomas>>[number];

export function toProgramViews(diplomas: ActiveDiploma[], locale: Locale): ProgramView[] {
  return diplomas.map((item) => {
    const groups: ProgramGroup[] = [];
    for (const tech of item.technologies) {
      const groupName = pickGroup(tech.i18n, locale);
      const last = groups[groups.length - 1];
      const trade = { id: tech.id, name: pickName(tech.name, tech.i18n, locale), outline: technologyOutlineKey(tech) };
      if (last && last.name === groupName) last.trades.push(trade);
      else groups.push({ name: groupName, trades: [trade] });
    }
    return {
      id: item.id,
      name: pickName(item.name, item.i18n, locale),
      en: readI18n(item.i18n).en?.name || item.name,
      field: readProgramField(item.i18n),
      trades: item.technologies.map((tech) => pickName(tech.name, tech.i18n, locale)),
      groups,
    };
  });
}

export function countTrades(diplomas: ActiveDiploma[]): number {
  return diplomas.reduce((sum, diploma) => sum + diploma.technologies.length, 0);
}

// Home ki chalti patti ke liye naam: har program se baari baari (taake shuru mein hi har shoba nazar aaye).
export function tickerTrades(programs: ProgramView[], limit = 30): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  const longest = Math.max(0, ...programs.map((program) => program.trades.length));
  for (let position = 0; position < longest && result.length < limit; position += 1) {
    for (const program of programs) {
      const name = program.trades[position];
      // Bohat lambe naam patti mein achhe nahi lagte.
      if (!name || name.length > 34 || seen.has(name)) continue;
      seen.add(name);
      result.push(name);
      if (result.length >= limit) break;
    }
  }
  return result;
}

// Namoone / talash ke liye sab se jaane pehchane shobe (naam English mein — database ka asal naam).
const SAMPLE_TRADE = "Civil Technology";
const POPULAR_TRADES = [
  SAMPLE_TRADE,
  "Electrical Technology",
  "Medical Laboratory Technician",
  "Web Development",
  "Electrician",
  "Dispenser",
  "Mechanical Technology",
];

export type FinderSuggestion = { id: string; name: string; program: string; medical: boolean };

// "Apna shoba talash karein" ke khali khane par dikhne wale chand mashhoor shobe — mukhtalif programs se
// (pehle POPULAR_TRADES, na milein to har program ki pehli technology).
export function finderSuggestions(diplomas: ActiveDiploma[], locale: Locale, limit = 6): FinderSuggestion[] {
  const result: FinderSuggestion[] = [];
  const add = (diploma: ActiveDiploma, trade: ActiveDiploma["technologies"][number]) => {
    if (result.length >= limit || result.some((item) => item.id === trade.id)) return;
    result.push({
      id: trade.id,
      name: pickName(trade.name, trade.i18n, locale),
      program: pickName(diploma.name, diploma.i18n, locale),
      medical: readProgramField(diploma.i18n) === "medical",
    });
  };
  for (const wanted of POPULAR_TRADES) {
    for (const diploma of diplomas) {
      const trade = diploma.technologies.find((item) => item.name === wanted);
      if (trade) {
        add(diploma, trade);
        break;
      }
    }
  }
  for (const diploma of diplomas) if (diploma.technologies[0]) add(diploma, diploma.technologies[0]);
  return result;
}

// Namoone ka certificate ("SAMPLE" mohr ke saath): sab se jaana pehchana shoba (DAE ki Civil Technology; na ho
// to pehla technical program) aur darmiyani level — teeno zabanon mein. Asal certificate nahi (number KQ-0000-…).
export function sampleCertificateView(diplomas: ActiveDiploma[], levels: LevelConfig[], portalUrl: string): CertificateView {
  const known = diplomas.find((item) => item.technologies.some((tech) => tech.name === SAMPLE_TRADE));
  const diploma = known || diplomas.find((item) => readProgramField(item.i18n) === "technical") || diplomas[0];
  const trade = diploma?.technologies.find((tech) => tech.name === SAMPLE_TRADE) || diploma?.technologies[0];
  const active = levels.filter((item) => item.isActive);
  const middle = active[Math.floor((active.length - 1) / 2)];
  const names = middle ? levelNames(middle) : null;
  const texts = {} as CertificateView["texts"];
  for (const locale of LOCALES) {
    texts[locale] = {
      diploma: diploma ? pickName(diploma.name, diploma.i18n, locale) : "",
      technology: trade ? pickName(trade.name, trade.i18n, locale) : getDict(locale).common.tagline,
      level: names?.[locale] || "",
    };
  }
  return {
    code: "KQ-0000-0000-0000",
    status: "valid",
    issuedAt: new Date().toISOString(),
    holderName: "Muhammad Ali",
    fatherName: "Muhammad Aslam",
    holderNameNative: "محمد علی",
    fatherNameNative: "محمد اسلم",
    level: middle?.level ?? null,
    texts,
    medical: false,
    verifyUrl: `${portalUrl}/verify`,
    sample: true,
  };
}
