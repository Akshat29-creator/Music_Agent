import type { DemoTrack } from "@/lib/player/types";

export function buildYouTubeWatchQueueUrl(tracks: readonly DemoTrack[]): string {
  const ids = Array.from(new Set(tracks.map((t) => t.ytId))).slice(0, 50);
  if (ids.length === 0) return "https://www.youtube.com";
  return `https://www.youtube.com/watch_videos?video_ids=${ids.join(",")}`;
}

export async function exportYouTubePlaylistWithOAuth(params: {
  accessToken: string;
  title: string;
  tracks: readonly DemoTrack[];
}): Promise<{ playlistUrl: string; addedCount: number }> {
  const createRes = await fetch(
    "https://www.googleapis.com/youtube/v3/playlists?part=snippet,status",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        snippet: {
          title: params.title,
          description: "Exported from CueClub — The aux, handled.",
        },
        status: { privacyStatus: "unlisted" },
      }),
    }
  );

  if (!createRes.ok) {
    throw new Error(`YouTube playlist create failed (${createRes.status})`);
  }

  const created = (await createRes.json()) as { id: string };
  let addedCount = 0;

  for (const track of params.tracks.slice(0, 30)) {
    const itemRes = await fetch(
      "https://www.googleapis.com/youtube/v3/playlistItems?part=snippet",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${params.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          snippet: {
            playlistId: created.id,
            resourceId: { kind: "youtube#video", videoId: track.ytId },
          },
        }),
      }
    );
    if (itemRes.ok) addedCount += 1;
  }

  return {
    playlistUrl: `https://www.youtube.com/playlist?list=${created.id}`,
    addedCount,
  };
}
