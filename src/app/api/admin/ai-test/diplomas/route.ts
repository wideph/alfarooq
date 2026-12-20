import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isProgramField, mergeI18n, withProgramField } from "@/lib/ai-test/content";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];

export async function GET() {
  const { denied } = await guardAiTestAdmin("aiTest:read");
  if (denied) return denied;
  try {
    const diplomas = await prisma.aiTestDiplomaType.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: {
        technologies: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
        _count: { select: { students: true } },
      },
    });
    return NextResponse.json({ diplomas });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const name = str(body.name, 120);
    if (!name) return jsonError("Diploma type ka naam likhein");
    const last = await prisma.aiTestDiplomaType.findFirst({ orderBy: { sortOrder: "desc" } });
    const diploma = await prisma.aiTestDiplomaType.create({
      data: {
        name,
        // Shoba (technical / medical) tarjumon ke saath hi i18n mein (lib/ai-test/content.ts).
        i18n: withProgramField(mergeI18n({}, body.i18n, ["name"]), isProgramField(body.field) ? body.field : "technical"),
        sortOrder: (last?.sortOrder ?? 0) + 1,
      },
    });
    return NextResponse.json({ diploma });
  } catch (error) {
    return serverError(error);
  }
}

// Tarteeb: { ids: [...] }
export async function PUT(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const ids = Array.isArray(body.ids) ? body.ids.map((id) => String(id)).slice(0, 500) : [];
    await prisma.$transaction(
      ids.map((id, index) => prisma.aiTestDiplomaType.updateMany({ where: { id }, data: { sortOrder: index + 1 } }))
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error);
  }
}
