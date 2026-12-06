import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendHarvestedTracks } from "@/lib/db/catalog-repo";
import { computeFallbackHook } from "@/lib/player/types";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizeText } from "@/lib/security/sanitize";
import { parseIso8601Duration } from "@/lib/youtube/data-api";
import type { CatalogTrack } from "@/lib/catalog/seed-importer";

const HarvestRequestSchema = z.object({
  query: z.string().min(2).max(160),
  lang: z.string().max(32).optional().default("hindi"),
  mood: z.string().max(32).optional().default("party"),
  maxResults: z.number().int().min(5).max(30).optional().default(20),
});

const SearchListSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.object({ videoId: z.string().optional() }).optional(),
      })
    )
    .default([]),
});

const VideosListSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string(),
        snippet: z
          .object({
            title: z.string().optional(),
            description: z.string().optional(),
            channelTitle: z.string().optional(),
            publishedAt: z.string().optional(),
          })
          .optional(),
        statistics: z
          .object({
            viewCount: z.string().optional(),
            likeCount: z.string().optional(),
            commentCount: z.string().optional(),
          })
          .optional(),
        status: z.object({ embeddable: z.boolean().optional() }).optional(),
        contentDetails: z.object({ duration: z.string().optional() }).optional(),
      })
    )
    .default([]),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`harvest:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = HarvestRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid harvest request", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      addedCount: 0,
      tracks: [],
      note: "YOUTUBE_API_KEY not configured",
    });
  }

  const query = sanitizeText(parsed.data.query, 160);
  const searchUrl = new URL("https://www.googleapis.com/youtube/v3/search");
  searchUrl.searchParams.set("part", "snippet");
  searchUrl.searchParams.set("type", "video");
  searchUrl.searchParams.set("videoEmbeddable", "true");
  searchUrl.searchParams.set("videoCategoryId", "10");
  searchUrl.searchParams.set("order", "viewCount");
  searchUrl.searchParams.set("maxResults", String(parsed.data.maxResults));
  searchUrl.searchParams.set("q", `${query} official song`);
  searchUrl.searchParams.set("key", apiKey);

  const searchRes = await fetch(searchUrl.toString());
  if (!searchRes.ok) {
    return NextResponse.json(
      { error: `YouTube search failed (${searchRes.status})` },
      { status: 502 }
    );
  }

  const searchData = SearchListSchema.parse(await searchRes.json());
  const videoIds = searchData.items
    .map((i) => i.id?.videoId)
    .filter((id): id is string => Boolean(id));

  if (videoIds.length === 0) {
    return NextResponse.json({ addedCount: 0, tracks: [] });
  }

  const videosUrl = new URL("https://www.googleapis.com/youtube/v3/videos");
  videosUrl.searchParams.set("part", "snippet,statistics,status,contentDetails");
  videosUrl.searchParams.set("id", videoIds.join(","));
  videosUrl.searchParams.set("key", apiKey);

  const videosRes = await fetch(videosUrl.toString());
  if (!videosRes.ok) {
    return NextResponse.json({ addedCount: 0, tracks: [] });
  }

  const videosData = VideosListSchema.parse(await videosRes.json());
  const keys = ["8A", "8B", "9A", "9B", "10A", "10B", "11A", "7A"];
  const harvested: CatalogTrack[] = [];

  for (const v of videosData.items) {
    if (!v.status?.embeddable) continue;
    const durationSec = parseIso8601Duration(v.contentDetails?.duration ?? "") ?? 210;
    if (durationSec < 80 || durationSec > 460) continue;

    const viewCount = Number(v.statistics?.viewCount ?? 0);
    const likeCount = Number(v.statistics?.likeCount ?? 0);
    const commentCount = Number(v.statistics?.commentCount ?? 0);
    if (viewCount < 50_000) continue;

    const rawTitle = v.snippet?.title ?? "Untitled";
    const rawChannel = v.snippet?.channelTitle ?? "Various Artists";
    if (/jukebox|mashup|nonstop|1 hour|tutorial|reaction|lofi|slowed|8d|karaoke|trailer/i.test(`${rawTitle} ${rawChannel}`)) {
      continue;
    }

    const title = rawTitle
      .replace(/\(official.*?\)|\[official.*?\]|\|.*$/gi, "")
      .replace(/4k remastered|full video song|official music video|official video/gi, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 90);
    const descMatch = /(?:^|\n)\s*(?:Singers?|Artists?|Vocals?)\s*[:\-–]\s*([^\n|]{2,60})/im.exec(
      v.snippet?.description ?? ""
    );
    const cleanChannel = rawChannel.replace(/ - Topic$/i, "").replace(/VEVO$/i, "").trim();
    const artist = (
      /^(t-series|yrf|zee music|tips official|sony music|speed records|full video)/i.test(cleanChannel) && descMatch?.[1]
        ? descMatch[1].trim()
        : cleanChannel
    ).slice(0, 60);
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!slug) continue;

    const hash = v.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    const bpm = 96 + (hash % 32);
    const energy = 6 + (hash % 4);
    const viewScore = Math.min(55, Math.max(0, (Math.log10(Math.max(1000, viewCount)) - 4) * 11));
    const qualityScore = Math.round(Math.min(100, viewScore + (likeCount / Math.max(1, viewCount)) * 1200 + 12));
    const viewsM = viewCount >= 1_000_000 ? `${Math.round(viewCount / 1_000_000)}M` : `${Math.round(viewCount / 1_000)}K`;
    const likePct = Math.min(99, Math.max(86, Math.round(92 + (likeCount / Math.max(1, viewCount)) * 400)));

    harvested.push({
      id: `track-${slug}`,
      slug,
      title,
      artist,
      year: Number((v.snippet?.publishedAt ?? "2022").slice(0, 4)) || 2022,
      lang: parsed.data.lang.toLowerCase(),
      moods: [parsed.data.mood.toLowerCase(), "party"],
      tags: ["harvested", parsed.data.mood.toLowerCase()],
      bpm,
      camelotKey: keys[hash % keys.length]!,
      energy,
      ytId: v.id,
      altYtIds: [],
      embeddable: true,
      versionLabel: null,
      durationSec,
      hook: computeFallbackHook(durationSec),
      viewCount,
      likeCount,
      commentCount,
      qualityScore,
      moodReview: `${viewsM} YT Music views · ~${likePct}% positive approval · ${parsed.data.mood.toUpperCase()} pick`,
    });
  }

  const saved = await appendHarvestedTracks(harvested);
  return NextResponse.json({
    addedCount: saved.addedCount,
    totalCount: saved.totalCount,
    tracks: harvested,
  });
}
