import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { guardAiTestAdmin, serverError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:read");
  if (denied) return denied;
  try {
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") || "").trim().slice(0, 100);
    const result = url.searchParams.get("result") || "";
    const where: Prisma.AiTestStudentWhereInput = {};
    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { fatherName: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { technologyName: { contains: q, mode: "insensitive" } },
      ];
    }
    if (["none", "pending", "passed", "failed"].includes(result)) where.resultStatus = result;

    const students = await prisma.aiTestStudent.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 300,
      select: {
        id: true,
        email: true,
        name: true,
        fatherName: true,
        nameNative: true,
        fatherNameNative: true,
        testLanguage: true,
        diplomaTypeName: true,
        technologyName: true,
        level: true,
        testAllowed: true,
        retakeBlocked: true,
        isActive: true,
        resultStatus: true,
        resultReason: true,
        resultAt: true,
        lastLoginAt: true,
        createdAt: true,
        payments: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { status: true, amountDue: true, attemptsAllowed: true, attemptsUsed: true, discountCode: true },
        },
        _count: { select: { attempts: true } },
        certificates: { orderBy: { issuedAt: "desc" }, take: 1, select: { code: true, status: true } },
      },
    });
    return NextResponse.json({ students });
  } catch (error) {
    return serverError(error);
  }
}
