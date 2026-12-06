import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { queryCatalog } from "@/lib/db/catalog-repo";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizeText } from "@/lib/security/sanitize";
import { fetchYouTubeTrackReviews } from "@/lib/youtube/data-api";

const ReviewsQuerySchema = z.object({
  ytId: z.string().min(5).max(32),
  mood: z.string().max(48).optional().default("party"),
});

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`yt-reviews:${ip}`, 45, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const parsed = ReviewsQuerySchema.safeParse({
    ytId: searchParams.get("ytId") ?? "",
    mood: searchParams.get("mood") ?? "party",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review query", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const ytId = sanitizeText(parsed.data.ytId, 32);
  const mood = sanitizeText(parsed.data.mood, 48);

  const catalog = await queryCatalog();
  const matched = catalog.find((t) => t.ytId === ytId);

  const summary = await fetchYouTubeTrackReviews({
    ytId,
    title: matched?.title,
    artist: matched?.artist,
    mood,
    viewCount: matched?.viewCount,
    likeCount: matched?.likeCount,
  });

  return NextResponse.json(summary, {
    headers: { "Cache-Control": "public, max-age=300" },
  });
}
