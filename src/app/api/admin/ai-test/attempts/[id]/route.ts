import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readEvents, readMcqAnswers, readMcqs, readShortQuestions } from "@/lib/ai-test/attempts";
import { guardAiTestAdmin, jsonError, serverError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];
export const dynamic = "force-dynamic";

// Review: AI ke sawal (expected answer ke saath), MCQ ka natija, recording ke tukde.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await guardAiTestAdmin("aiTest:read");
  if (denied) return denied;
  try {
    const { id } = await params;
    const attempt = await prisma.aiTestAttempt.findUnique({
      where: { id },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            fatherName: true,
            email: true,
            diplomaTypeName: true,
            technologyName: true,
            retakeBlocked: true,
            resultStatus: true,
          },
        },
        certificate: { select: { id: true, code: true, status: true } },
        payment: { select: { id: true, amountDue: true, discountCode: true, attemptsAllowed: true, attemptsUsed: true } },
        chunks: {
          orderBy: [{ segment: "asc" }, { seq: "asc" }],
          select: { id: true, segment: true, seq: true, size: true, mimeType: true },
        },
      },
    });
    if (!attempt) return jsonError("Test nahi mila", 404);
    const mcqs = readMcqs(attempt.mcqs);
    return NextResponse.json({
      attempt: {
        ...attempt,
        shortQuestions: readShortQuestions(attempt.shortQuestions),
        mcqs,
        mcqAnswers: readMcqAnswers(attempt.mcqAnswers, mcqs.length),
        events: readEvents(attempt.events),
      },
    });
  } catch (error) {
    return serverError(error);
  }
}
