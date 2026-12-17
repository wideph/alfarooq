import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const { id } = await params;
    const body = await readJson(request);
    const data: { text?: string; isActive?: boolean } = {};
    if (body.text !== undefined) {
      const text = str(body.text, 3000);
      if (!text) return jsonError("Hidayat ka text likhein");
      data.text = text;
    }
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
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
