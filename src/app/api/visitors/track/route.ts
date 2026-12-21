import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendVisitorSignal } from "@/lib/ad-signals";
import { clientIp, rateLimitWait, recordAttempt } from "@/lib/rate-limit";
import {
  canonicalizeTrackedUrl,
  findBlockedVisitorByIp,
  findOrCreateMergedVisitor,
  getClientIpFromHeaders,
} from "@/lib/visitor-server";

function clean(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 500) : null;
}

function sourceRank(source: string | null | undefined) {
  if (!source) return 0;
  const normalized = source.toLowerCase();
  if (normalized === "direct" || normalized === "unknown") return 1;
  return 2;
}

function chooseSource(current: string | null | undefined, incoming: string | null) {
  return sourceRank(incoming) > sourceRank(current) ? incoming : current || incoming;
}

function referrerRank(referrer: string | null | undefined) {
  if (!referrer) return 0;
  const normalized = referrer.toLowerCase();
  if (normalized === "direct" || normalized === "unknown") return 1;
  return 2;
}

function chooseReferrer(current: string | null | undefined, incoming: string | null) {
  return referrerRank(incoming) > referrerRank(current) ? incoming : current || incoming;
}

// Har IP se 10 minute mein zyada se zyada 120 track — warna script naye visitorKey bhej kar DB aur
// Meta / Google / TikTok ke data mein bhar sakti. (Mobile network par kai log ek IP par — is liye hadd khuli.)
const TRACK_IP_LIMIT = 120;
const TRACK_WINDOW_MS = 10 * 60 * 1000;

export async function POST(request: NextRequest) {
  const limitKey = `track:ip:${clientIp(request)}`;
  if (rateLimitWait([{ key: limitKey, limit: TRACK_IP_LIMIT }]) > 0) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }
  recordAttempt([limitKey], TRACK_WINDOW_MS);

  try {
    const body = await request.json();
    const visitorKey = clean(body.visitorKey);
    const previousVisitorKey = clean(body.previousVisitorKey);

    if (!visitorKey) {
      return NextResponse.json({ error: "visitorKey zaroori hai" }, { status: 400 });
    }

    const timeDelta = Math.max(0, Math.min(Number(body.timeDeltaSeconds) || 0, 60));
    const now = new Date();
    const ipAddress = getClientIpFromHeaders(request.headers);
    const currentPath = canonicalizeTrackedUrl(clean(body.currentPath));
    const landingPage = canonicalizeTrackedUrl(clean(body.landingPage));
    const referrer = canonicalizeTrackedUrl(clean(body.referrer));
    const incomingSource = clean(body.source);
    const [existingBeforeMerge, previousBeforeMerge, blockedByIp] = await Promise.all([
      prisma.visitor.findUnique({ where: { visitorKey } }),
      previousVisitorKey && previousVisitorKey !== visitorKey
        ? prisma.visitor.findUnique({ where: { visitorKey: previousVisitorKey } })
        : Promise.resolve(null),
      findBlockedVisitorByIp(ipAddress),
    ]);
    const shouldBlock = Boolean(blockedByIp);
    const currentSource = existingBeforeMerge?.source || previousBeforeMerge?.source;
    const currentReferrer =
      existingBeforeMerge?.referrer || previousBeforeMerge?.referrer;

    const visitor = await findOrCreateMergedVisitor({
      visitorKey,
      previousVisitorKey,
      create: {
        source: incomingSource,
        medium: clean(body.medium),
        campaign: clean(body.campaign),
        referrer,
        landingPage,
        currentPath,
        userAgent: request.headers.get("user-agent"),
        ipAddress,
        ...(shouldBlock ? { status: "blocked" } : {}),
        timeSpentSeconds: timeDelta,
        firstSeenAt: now,
        lastSeenAt: now,
      },
      update: {
        source: chooseSource(currentSource, incomingSource),
        medium: existingBeforeMerge?.medium || clean(body.medium),
        campaign: existingBeforeMerge?.campaign || clean(body.campaign),
        referrer: chooseReferrer(currentReferrer, referrer),
        landingPage: existingBeforeMerge?.landingPage || landingPage,
        currentPath: currentPath || existingBeforeMerge?.currentPath,
        userAgent: existingBeforeMerge?.userAgent || request.headers.get("user-agent"),
        ipAddress: existingBeforeMerge?.ipAddress || previousBeforeMerge?.ipAddress || ipAddress,
        ...(shouldBlock ? { status: "blocked" } : {}),
        timeSpentSeconds: { increment: timeDelta },
        lastSeenAt: now,
      },
    });

    if (!shouldBlock && !existingBeforeMerge && !previousBeforeMerge) {
      const signal = await sendVisitorSignal(visitor, "PageView", {
        landing_page: visitor.landingPage,
      });

      await prisma.visitorEvent.create({
        data: {
          visitorId: visitor.id,
          eventName: "PageView",
          status: visitor.status,
          payload: {
            source: visitor.source,
            referrer: visitor.referrer,
            landingPage: visitor.landingPage,
          },
          sentToMeta: signal.sentToMeta,
          sentToGoogle: signal.sentToGoogle,
          sentToTikTok: signal.sentToTikTok,
          error: signal.error,
        },
      });
    }

    return NextResponse.json({
      visitorId: visitor.id,
      visitorKey: visitor.visitorKey,
      status: visitor.status,
    });
  } catch (error) {
    // Asal ghalti sirf server log mein — public ko database ki tafseel nahi.
    console.error("[visitors/track]", error);
    return NextResponse.json({ error: "Visitor track nahi ho saka" }, { status: 500 });
  }
}
