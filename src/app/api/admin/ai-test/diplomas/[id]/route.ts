import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isProgramField, mergeI18n, readProgramField, withProgramField, type I18nMap } from "@/lib/ai-test/content";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const { id } = await params;
    const body = await readJson(request);
    const data: { name?: string; isActive?: boolean; i18n?: I18nMap & { field?: "medical" } } = {};
    if (body.name !== undefined) {
      const name = str(body.name, 120);
      if (!name) return jsonError("Naam khali nahi ho sakta");
      data.name = name;
    }
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
    if (body.field !== undefined && !isProgramField(body.field)) return jsonError("Shoba technical ya medical chunein");
    if (body.i18n !== undefined || body.field !== undefined) {
      const current = await prisma.aiTestDiplomaType.findUnique({ where: { id }, select: { i18n: true } });
      // Naam ke tarjume badlein to shoba wahi rahe; shoba badlein to tarjume wahi.
      const names = body.i18n !== undefined ? mergeI18n(current?.i18n, body.i18n, ["name"]) : mergeI18n(current?.i18n, {}, ["name"]);
      data.i18n = withProgramField(names, isProgramField(body.field) ? body.field : readProgramField(current?.i18n));
    }
    const diploma = await prisma.aiTestDiplomaType.update({ where: { id }, data });
    return NextResponse.json({ diploma });
  } catch (error) {
    return serverError(error);
  }
}

// Delete: us ki technologies bhi. Students ka record (naam snapshot) rehta hai.
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const { id } = await params;
    await prisma.aiTestDiplomaType.deleteMany({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error);
  }
}
