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
    const data: { name?: string; aiTopics?: string; isActive?: boolean } = {};
    if (body.name !== undefined) {
      const name = str(body.name, 160);
      if (!name) return jsonError("Naam khali nahi ho sakta");
      data.name = name;
    }
    if (body.aiTopics !== undefined) data.aiTopics = str(body.aiTopics, 2000);
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
    const technology = await prisma.aiTestTechnology.update({ where: { id }, data });
    return NextResponse.json({ technology });
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const { id } = await params;
    await prisma.aiTestTechnology.deleteMany({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error);
  }
}
