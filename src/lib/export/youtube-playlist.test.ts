import { describe, expect, it } from "vitest";
import { DEMO_TRACKS } from "@/lib/player/demo-tracks";
import { makeSetSlug } from "@/lib/db/sets-repo";
import { buildYouTubeWatchQueueUrl } from "./youtube-playlist";

describe("YouTube export & set slug helpers", () => {
  it("builds deduplicated watch_videos playlist URL", () => {
    const url = buildYouTubeWatchQueueUrl([...DEMO_TRACKS, DEMO_TRACKS[0]!]);
    expect(url).toContain("https://www.youtube.com/watch_videos?video_ids=");
    const ids = url.split("video_ids=")[1]!.split(",");
    expect(ids.length).toBe(DEMO_TRACKS.length);
  });

  it("generates URL-safe set slugs", () => {
    const slug = makeSetSlug("Sangeet Night 2026!");
    expect(slug).toMatch(/^sangeet-night-2026-[a-z0-9]{4}$/);
  });
});
