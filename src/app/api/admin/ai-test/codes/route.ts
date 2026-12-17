import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeDiscountCode, parseCodeBody } from "@/lib/ai-test/discount";
import { guardAiTestAdmin, jsonError, readJson, serverError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];

export async function GET() {
  const { denied } = await guardAiTestAdmin("aiTest:read");
  if (denied) return denied;
  try {
    const codes = await prisma.aiTestDiscountCode.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
    return NextResponse.json({ codes });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const code = normalizeDiscountCode(body.code);
    if (!/^[A-Z0-9_-]{3,40}$/.test(code)) return jsonError("Code 3–40 huroof (A-Z, 0-9, - _)");
    const parsed = parseCodeBody(body);
    if ("error" in parsed) return jsonError(parsed.error ?? "Ghalat data");
    const exists = await prisma.aiTestDiscountCode.findUnique({ where: { code }, select: { id: true } });
    if (exists) return jsonError("Ye code pehle se maujood hai", 409);
    const created = await prisma.aiTestDiscountCode.create({ data: { code, ...parsed.data } });
    return NextResponse.json({ code: created });
  } catch (error) {
    return serverError(error);
  }
}
