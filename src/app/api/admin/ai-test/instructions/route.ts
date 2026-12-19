import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";
import { mergeI18n } from "@/lib/ai-test/content";

export const preferredRegion = ["sin1"];

export async function GET() {
  const { denied } = await guardAiTestAdmin("aiTest:read");
  if (denied) return denied;
  try {
    const instructions = await prisma.aiTestInstruction.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json({ instructions });
  } catch (error) {
    return serverError(error);
  }
}

// Nayi hidayat (aakhir mein). Urdu text + ikhtiyari tarjume { en: { text }, ar: { text } }.
export async function POST(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const text = str(body.text, 3000);
    if (!text) return jsonError("Hidayat ka text likhein");
    const last = await prisma.aiTestInstruction.findFirst({ orderBy: { sortOrder: "desc" } });
    const instruction = await prisma.aiTestInstruction.create({
      data: {
        text,
        i18n: mergeI18n({}, body.i18n, ["text"]),
        sortOrder: (last?.sortOrder ?? 0) + 1,
        isActive: body.isActive !== false,
      },
    });
    return NextResponse.json({ instruction });
  } catch (error) {
    return serverError(error);
  }
}

// Tarteeb: { ids: [...] } — isi tarteeb se sortOrder 1, 2, 3…
export async function PUT(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const ids = Array.isArray(body.ids) ? body.ids.map((id) => String(id)).slice(0, 500) : [];
    await prisma.$transaction(
      ids.map((id, index) => prisma.aiTestInstruction.updateMany({ where: { id }, data: { sortOrder: index + 1 } }))
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error);
  }
}
