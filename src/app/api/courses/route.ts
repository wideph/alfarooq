import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getFreshAdminSession, getSession, hasAnyPermission, requirePermission, type AdminSession } from "@/lib/auth";
import { parseOrder } from "@/lib/parse-order";

// Same freshness rule as requirePermission: a JWT younger than 15 min is
// trusted without a DB round trip (this route is also hit by the public
// courses page, where the DB check was pure latency).
const FRESH_SESSION_MAX_AGE_MS = 15 * 60 * 1000;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const adminView = searchParams.get("admin") === "true";
  let session = await getSession();
  if (session) {
    const iat = (session as AdminSession & { iat?: number }).iat;
    const isFresh = typeof iat === "number" && Date.now() - iat * 1000 < FRESH_SESSION_MAX_AGE_MS;
    // Stale token: one DB re-check so revoked admins lose the admin view.
    if (!isFresh) session = await getFreshAdminSession();
  }
  const canSeeAdminCourses =
    adminView &&
    hasAnyPermission(session, [
      "courses:read",
      "courses:write",
      "samples:read",
      "samples:write",
      "qa:read",
      "qa:write",
      "userQuestions:read",
      "userQuestions:write",
      "botTraining:read",
      "botTraining:write",
    ]);

  const where =
    canSeeAdminCourses
      ? {}
      : { isPublished: true };

  const courses = await prisma.course.findMany({
    where,
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    include: {
      _count: { select: { samples: true, questions: true } },
    },
  });

  return NextResponse.json(courses, {
    headers: {
      // "?admin=true" ka jawab (unpublished courses samait) kabhi CDN par na rukay — warna agla
      // koi bhi visitor wahi URL khol kar admin ki fehrist dekh leta. Sirf public view cache.
      "Cache-Control": adminView ? "private, no-store" : "public, s-maxage=120, stale-while-revalidate=300",
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    await requirePermission("courses:write");
  } catch (error) {
    const status = error instanceof Error && error.message === "Forbidden" ? 403 : 401;
    return NextResponse.json({ error: "Unauthorized" }, { status });
  }

  try {
    const body = await request.json();
    const { title, description, isPublished = true, order = 0 } = body;

    if (!title?.trim() || !description?.trim()) {
      return NextResponse.json(
        { error: "Title aur description zaroori hain" },
        { status: 400 }
      );
    }

    const course = await prisma.course.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        isPublished: Boolean(isPublished),
        order: parseOrder(order),
      },
    });

    revalidateTag("courses");

    return NextResponse.json(course, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Course create fail" }, { status: 500 });
  }
}
