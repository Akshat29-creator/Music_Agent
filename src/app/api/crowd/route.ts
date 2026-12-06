import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendHarvestedTracks, queryCatalog } from "@/lib/db/catalog-repo";
import { computeFallbackHook } from "@/lib/player/types";
import { parseIso8601Duration } from "@/lib/youtube/data-api";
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
    action: z.literal("custom_request"),
    slug: z.string().min(2).max(64),
    query: z.string().min(2).max(120),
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

  if (data.action === "custom_request") {
    const cleanQuery = sanitizeText(data.query, 120);
    const catalog = await queryCatalog({ search: cleanQuery });
    if (catalog.length > 0) {
      const top = catalog[0]!;
      const created = await addCrowdRequest({
        slug: data.slug,
        trackId: top.id,
        trackTitle: top.title,
        trackArtist: top.artist,
        guestName: data.guestName,
        dedication: data.dedication,
      });
      return NextResponse.json({ request: created });
    }

    const apiKey = process.env.YOUTUBE_API_KEY;
    if (apiKey) {
      try {
        const sUrl = new URL("https://www.googleapis.com/youtube/v3/search");
        sUrl.searchParams.set("part", "snippet");
        sUrl.searchParams.set("type", "video");
        sUrl.searchParams.set("videoEmbeddable", "true");
        sUrl.searchParams.set("videoCategoryId", "10");
        sUrl.searchParams.set("maxResults", "1");
        sUrl.searchParams.set("q", `${cleanQuery} official song`);
        sUrl.searchParams.set("key", apiKey);

        const sRes = await fetch(sUrl.toString());
        if (sRes.ok) {
          const sJson = (await sRes.json()) as {
            items?: Array<{ id?: { videoId?: string }; snippet?: { title?: string; channelTitle?: string } }>;
          };
          const vid = sJson.items?.[0]?.id?.videoId;
          if (vid) {
            const vUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,status&id=${vid}&key=${apiKey}`;
            const vRes = await fetch(vUrl);
            const vJson = vRes.ok
              ? ((await vRes.json()) as {
                  items?: Array<{
                    status?: { embeddable?: boolean };
                    snippet?: { title?: string; channelTitle?: string };
                    contentDetails?: { duration?: string };
                  }>;
                })
              : null;
            const info = vJson?.items?.[0];
            if (!info || info.status?.embeddable !== false) {
              const title = (info?.snippet?.title ?? sJson.items?.[0]?.snippet?.title ?? cleanQuery)
                .replace(/\(official.*?\)|\[official.*?\]|\|.*$/gi, "")
                .trim()
                .slice(0, 90);
              const artist = (info?.snippet?.channelTitle ?? sJson.items?.[0]?.snippet?.channelTitle ?? "Crowd Request")
                .replace(/ - Topic$/i, "")
                .trim()
                .slice(0, 60);
              const durationSec = parseIso8601Duration(info?.contentDetails?.duration ?? "") ?? 210;
              const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || vid;
              const newTrack = {
                id: `track-${slug}`,
                slug,
                title,
                artist,
                year: 2024,
                lang: "hindi",
                moods: ["party", "dance"],
                tags: ["crowd-request", "party"],
                bpm: 116,
                camelotKey: "8A",
                energy: 8,
                ytId: vid,
                altYtIds: [],
                embeddable: true,
                versionLabel: null,
                durationSec,
                hook: computeFallbackHook(durationSec),
                qualityScore: 85,
                moodReview: "Crowd QR live request",
              };
              await appendHarvestedTracks([newTrack]);
              const created = await addCrowdRequest({
                slug: data.slug,
                trackId: newTrack.id,
                trackTitle: newTrack.title,
                trackArtist: newTrack.artist,
                guestName: data.guestName,
                dedication: data.dedication,
              });
              return NextResponse.json({ request: created });
            }
          }
        }
      } catch {
        // Fallback if YouTube search unavailable
      }
    }

    return NextResponse.json(
      { error: "Song not found in catalog right now" },
      { status: 404 }
    );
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
