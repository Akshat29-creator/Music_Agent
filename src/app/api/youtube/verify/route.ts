import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { verifyYouTubeVideos } from "@/lib/youtube/data-api";

const VerifyBodySchema = z.object({
  videoIds: z.array(z.string().min(1).max(32)).min(1).max(50),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`yt-verify:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = VerifyBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid videoIds payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const results = await verifyYouTubeVideos(parsed.data.videoIds);
  return NextResponse.json({
    results: Array.from(results.values()),
  });
}
