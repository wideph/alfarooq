import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { TECHNOLOGY_I18N_FIELDS, mergeI18n } from "@/lib/ai-test/content";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];

export async function POST(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const diplomaTypeId = str(body.diplomaTypeId, 60);
    const name = str(body.name, 160);
    if (!name) return jsonError("Technology ka naam likhein");
    const diploma = await prisma.aiTestDiplomaType.findUnique({ where: { id: diplomaTypeId } });
    if (!diploma) return jsonError("Diploma type nahi mila", 404);
    const last = await prisma.aiTestTechnology.findFirst({
      where: { diplomaTypeId },
      orderBy: { sortOrder: "desc" },
    });
    const technology = await prisma.aiTestTechnology.create({
      data: {
        diplomaTypeId,
        name,
        aiTopics: str(body.aiTopics, 2000),
        i18n: mergeI18n({}, body.i18n, TECHNOLOGY_I18N_FIELDS),
        sortOrder: (last?.sortOrder ?? 0) + 1,
      },
    });
    return NextResponse.json({ technology });
  } catch (error) {
    return serverError(error);
  }
}

// Tarteeb: { ids: [...] } (ek diploma ki technologies).
export async function PUT(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const ids = Array.isArray(body.ids) ? body.ids.map((id) => String(id)).slice(0, 500) : [];
    await prisma.$transaction(
      ids.map((id, index) => prisma.aiTestTechnology.updateMany({ where: { id }, data: { sortOrder: index + 1 } }))
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error);
  }
}
