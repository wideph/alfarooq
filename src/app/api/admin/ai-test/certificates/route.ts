import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { certificateView, issueCertificateForAttempt } from "@/lib/ai-test/certificates";
import { normalizeCertificateCode } from "@/lib/ai-test/certificate-code";
import { getAiTestSettings } from "@/lib/ai-test/settings";
import { getPublicPortalUrl } from "@/lib/ai-test/portal-server";
import { guardAiTestAdmin, jsonError, readJson, serverError, str } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];

// Admin → Certificates: jari shuda certificates (talash / status), aur kisi Pass
// test ka certificate haath se jari karna (agar Pass ke waqt jari na ho saka).
export async function GET(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:read");
  if (denied) return denied;
  try {
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") || "").trim().slice(0, 100);
    const status = url.searchParams.get("status") || "";
    const where: Prisma.AiTestCertificateWhereInput = {};
    if (status === "valid" || status === "revoked") where.status = status;
    if (q) {
      const code = normalizeCertificateCode(q);
      where.OR = [
        { code: { contains: code || q.toUpperCase() } },
        { holderName: { contains: q, mode: "insensitive" } },
        { fatherName: { contains: q, mode: "insensitive" } },
        { technologyName: { contains: q, mode: "insensitive" } },
        { student: { email: { contains: q, mode: "insensitive" } } },
      ];
    }
    const [rows, total, valid, settings, missing] = await Promise.all([
      prisma.aiTestCertificate.findMany({
        where,
        orderBy: { issuedAt: "desc" },
        take: 200,
        include: { student: { select: { id: true, email: true } } },
      }),
      prisma.aiTestCertificate.count(),
      prisma.aiTestCertificate.count({ where: { status: "valid" } }),
      getAiTestSettings(),
      // Pass magar certificate nahi (jari karte waqt masla) — yahan se jari.
      prisma.aiTestAttempt.findMany({
        where: { status: "passed", certificate: { is: null } },
        orderBy: { decidedAt: "desc" },
        take: 50,
        select: {
          id: true,
          technologyName: true,
          level: true,
          decidedAt: true,
          student: { select: { name: true, fatherName: true, email: true } },
        },
      }),
    ]);
    const portalUrl = await getPublicPortalUrl(settings.testDomain);
    return NextResponse.json({
      total,
      valid,
      missing,
      certificates: rows.map((row) => ({
        id: row.id,
        attemptId: row.attemptId,
        studentId: row.studentId,
        studentEmail: row.student?.email || "",
        diplomaTypeName: row.diplomaTypeName,
        technologyName: row.technologyName,
        revokedAt: row.revokedAt?.toISOString() || null,
        revokeReason: row.revokeReason,
        view: certificateView(row, portalUrl),
      })),
    });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  const { denied } = await guardAiTestAdmin("aiTest:write");
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const attemptId = str(body.attemptId, 60);
    const attempt = attemptId
      ? await prisma.aiTestAttempt.findUnique({ where: { id: attemptId }, select: { status: true } })
      : null;
    if (!attempt) return jsonError("Test nahi mila", 404);
    if (attempt.status !== "passed") return jsonError("Certificate sirf Pass test ka jari hota hai");
    const certificate = await issueCertificateForAttempt(attemptId);
    if (!certificate) return jsonError("Certificate jari nahi ho saka (student record nahi mila)");
    return NextResponse.json({ success: true, code: certificate.code, status: certificate.status });
  } catch (error) {
    return serverError(error);
  }
}
