import { prisma } from "@/lib/prisma";
import { pickName, readProgramField, type ProgramField } from "@/lib/ai-test/content";
import type { CertificateView } from "@/lib/ai-test/certificates";
import { LOCALES, getDict, type Locale } from "@/lib/ai-test/i18n";
import { levelNames, type LevelConfig } from "@/lib/ai-test/levels";

// Student ko dikhne wale programs (diploma types) aur un ke shobe — home, /programs,
// /certificate (namoona) aur register teeno yahin se.

export type ProgramView = { id: string; name: string; field: ProgramField; trades: string[] };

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
  return diplomas.map((item) => ({
    id: item.id,
    name: pickName(item.name, item.i18n, locale),
    field: readProgramField(item.i18n),
    trades: item.technologies.map((tech) => pickName(tech.name, tech.i18n, locale)),
  }));
}

// Namoone ka certificate ("SAMPLE" mohr ke saath): pehla technical diploma / technology aur
// darmiyani level — teeno zabanon mein. Asal certificate nahi (number KQ-0000-…).
export function sampleCertificateView(diplomas: ActiveDiploma[], levels: LevelConfig[], portalUrl: string): CertificateView {
  const diploma = diplomas.find((item) => readProgramField(item.i18n) === "technical") || diplomas[0];
  const trade = diploma?.technologies[0];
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
