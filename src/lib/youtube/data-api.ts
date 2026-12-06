import { z } from "zod";

const YouTubeVideoItemSchema = z.object({
  id: z.string(),
  status: z
    .object({
      embeddable: z.boolean().optional(),
      privacyStatus: z.string().optional(),
    })
    .optional(),
  contentDetails: z
    .object({
      duration: z.string().optional(),
    })
    .optional(),
});

const YouTubeVideosResponseSchema = z.object({
  items: z.array(YouTubeVideoItemSchema).default([]),
});

export interface YouTubeVideoVerification {
  readonly videoId: string;
  readonly embeddable: boolean;
  readonly durationSec: number | null;
  readonly source: "youtube_data_api" | "unverified_offline";
}

export function parseIso8601Duration(iso: string): number | null {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!match) return null;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  const total = hours * 3600 + minutes * 60 + seconds;
  return total > 0 ? total : null;
}

export async function verifyYouTubeVideos(
  videoIds: readonly string[]
): Promise<Map<string, YouTubeVideoVerification>> {
  const result = new Map<string, YouTubeVideoVerification>();
  const uniqueIds = Array.from(new Set(videoIds.filter(Boolean))).slice(0, 50);
  if (uniqueIds.length === 0) return result;

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    for (const id of uniqueIds) {
      result.set(id, {
        videoId: id,
        embeddable: true,
        durationSec: null,
        source: "unverified_offline",
      });
    }
    return result;
  }

  try {
    const url = new URL("https://www.googleapis.com/youtube/v3/videos");
    url.searchParams.set("part", "status,contentDetails");
    url.searchParams.set("id", uniqueIds.join(","));
    url.searchParams.set("key", apiKey);

    const res = await fetch(url.toString(), {
      method: "GET",
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      throw new Error(`YouTube Data API returned ${res.status}`);
    }

    const json: unknown = await res.json();
    const parsed = YouTubeVideosResponseSchema.parse(json);

    for (const item of parsed.items) {
      const embeddable = item.status?.embeddable ?? false;
      const durationSec = item.contentDetails?.duration
        ? parseIso8601Duration(item.contentDetails.duration)
        : null;

      result.set(item.id, {
        videoId: item.id,
        embeddable,
        durationSec,
        source: "youtube_data_api",
      });
    }
  } catch {
    for (const id of uniqueIds) {
      if (!result.has(id)) {
        result.set(id, {
          videoId: id,
          embeddable: true,
          durationSec: null,
          source: "unverified_offline",
        });
      }
    }
  }

  return result;
}
