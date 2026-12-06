import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { queryCatalog } from "@/lib/db/catalog-repo";
import {
  addCrowdRequest,
  CrowdRequestStatusSchema,
  getSetBySlug,
  incrementCrowdReaction,
  listCrowdRequests,
  moderateCrowdRequest,
  upvoteCrowdRequest,
} from "@/lib/db/sets-repo";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizeText } from "@/lib/security/sanitize";

const CrowdPostSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("request"),
    slug: z.string().min(2).max(64),
    trackId: z.string().min(1).max(120),
    guestName: z.string().max(50).optional().default("Guest"),
    dedication: z.string().max(160).nullable().optional().default(null),
  }),
  z.object({
    action: z.literal("upvote"),
    slug: z.string().min(2).max(64),
    requestId: z.string().min(1).max(120),
  }),
  z.object({
    action: z.literal("fire"),
    slug: z.string().min(2).max(64),
  }),
  z.object({
    action: z.literal("skip_vote"),
    slug: z.string().min(2).max(64),
  }),
]);

const CrowdPatchSchema = z.object({
  requestId: z.string().min(1).max(120),
  status: CrowdRequestStatusSchema,
});

export async function GET(req: NextRequest) {
  const rawSlug = req.nextUrl.searchParams.get("slug");
  if (!rawSlug) {
    return NextResponse.json({ error: "slug is required" }, { status: 400 });
  }
  const slug = sanitizeText(rawSlug, 64);
  const set = await getSetBySlug(slug);
  const requests = await listCrowdRequests(slug);
  return NextResponse.json({ set, requests });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`crowd-post:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = CrowdPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid crowd action", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (data.action === "request") {
    const catalog = await queryCatalog();
    const track = catalog.find((t) => t.id === data.trackId);
    if (!track) {
      return NextResponse.json({ error: "Track not found" }, { status: 404 });
    }
    const created = await addCrowdRequest({
      slug: data.slug,
      trackId: track.id,
      trackTitle: track.title,
      trackArtist: track.artist,
      guestName: data.guestName,
      dedication: data.dedication,
    });
    return NextResponse.json({ request: created });
  }

  if (data.action === "upvote") {
    const updated = await upvoteCrowdRequest(data.requestId);
    if (!updated) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }
    return NextResponse.json({ request: updated });
  }

  const set = await incrementCrowdReaction(data.slug, data.action);
  return NextResponse.json({ set });
}

export async function PATCH(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = CrowdPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid moderation payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const updated = await moderateCrowdRequest(
    parsed.data.requestId,
    parsed.data.status
  );
  if (!updated) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }
  return NextResponse.json({ request: updated });
}
