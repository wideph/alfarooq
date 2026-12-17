import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardAiTestAdmin, serverError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:read");
  if (denied) return denied;
  try {
    const status = new URL(request.url).searchParams.get("status") || "pending";
    const payments = await prisma.aiTestPayment.findMany({
      where: ["pending", "approved", "rejected"].includes(status) ? { status } : {},
      orderBy: { createdAt: status === "pending" ? "asc" : "desc" },
      take: 300,
      include: {
        student: {
          select: { id: true, name: true, fatherName: true, email: true, diplomaTypeName: true, technologyName: true },
        },
      },
    });
    const pendingCount = await prisma.aiTestPayment.count({ where: { status: "pending" } });
    return NextResponse.json({
      pendingCount,
      payments: payments.map(({ slipKey, ...payment }) => ({ ...payment, hasSlip: Boolean(slipKey) })),
    });
  } catch (error) {
    return serverError(error);
  }
}
