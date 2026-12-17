import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardAiTestAdmin, jsonError, readJson, serverError } from "@/lib/ai-test/http";
import { parseCodeBody } from "@/lib/ai-test/discount";

export const preferredRegion = ["sin1"];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const { id } = await params;
    const body = await readJson(request);
    // Sirf on / off.
    if (Object.keys(body).length === 1 && body.isActive !== undefined) {
      const code = await prisma.aiTestDiscountCode.update({ where: { id }, data: { isActive: Boolean(body.isActive) } });
      return NextResponse.json({ code });
    }
    const parsed = parseCodeBody(body);
    if ("error" in parsed) return jsonError(parsed.error ?? "Ghalat data");
    const code = await prisma.aiTestDiscountCode.update({ where: { id }, data: parsed.data });
    return NextResponse.json({ code });
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const { id } = await params;
    await prisma.aiTestDiscountCode.deleteMany({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error);
  }
}
