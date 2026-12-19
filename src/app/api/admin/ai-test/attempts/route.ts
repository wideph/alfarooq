import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { finalizeStaleAttempts } from "@/lib/ai-test/attempts";
import { guardAiTestAdmin, serverError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];
export const dynamic = "force-dynamic";

const STATUSES = ["in_progress", "submitted", "passed", "failed"];

export async function GET(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:read");
  if (denied) return denied;
  try {
    await finalizeStaleAttempts();
    const status = new URL(request.url).searchParams.get("status") || "submitted";
    const attempts = await prisma.aiTestAttempt.findMany({
      where: STATUSES.includes(status) ? { status } : {},
      orderBy: { createdAt: status === "submitted" ? "asc" : "desc" },
      take: 300,
      select: {
        id: true,
        attemptNo: true,
        status: true,
        diplomaTypeName: true,
        technologyName: true,
        level: true,
        levelName: true,
        language: true,
        mcqScore: true,
        mcqTotal: true,
        incomplete: true,
        startedAt: true,
        submittedAt: true,
        decidedAt: true,
        failReason: true,
        recordingBytes: true,
        recordingDeleted: true,
        createdAt: true,
        student: { select: { id: true, name: true, fatherName: true, email: true } },
        _count: { select: { chunks: true } },
        certificate: { select: { code: true, status: true } },
      },
    });
    const pendingReview = await prisma.aiTestAttempt.count({ where: { status: "submitted" } });
    return NextResponse.json({ attempts, pendingReview });
  } catch (error) {
    return serverError(error);
  }
}
