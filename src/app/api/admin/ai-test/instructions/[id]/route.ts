import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";
import { mergeI18n, type I18nMap } from "@/lib/ai-test/content";

export const preferredRegion = ["sin1"];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const { id } = await params;
    const body = await readJson(request);
    const data: { text?: string; isActive?: boolean; i18n?: I18nMap } = {};
    if (body.text !== undefined) {
      const text = str(body.text, 3000);
      if (!text) return jsonError("Hidayat ka text likhein");
      data.text = text;
    }
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
    if (body.i18n !== undefined) {
      const current = await prisma.aiTestInstruction.findUnique({ where: { id }, select: { i18n: true } });
      data.i18n = mergeI18n(current?.i18n, body.i18n, ["text"]);
    }
    const instruction = await prisma.aiTestInstruction.update({ where: { id }, data });
    return NextResponse.json({ instruction });
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const { id } = await params;
    await prisma.aiTestInstruction.deleteMany({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error);
  }
}
