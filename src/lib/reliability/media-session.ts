import type { DemoTrack } from "@/lib/player/types";

interface WakeLockSentinelLike {
  release(): Promise<void>;
}

export async function acquireScreenWakeLock(): Promise<WakeLockSentinelLike | null> {
  if (typeof navigator === "undefined" || !("wakeLock" in navigator)) {
    return null;
  }
  try {
    const wl = navigator.wakeLock as {
      request(type: "screen"): Promise<WakeLockSentinelLike>;
    };
    return await wl.request("screen");
  } catch {
    return null;
  }
}

export function syncMediaSession(
  track: DemoTrack,
  handlers: {
    onPlay: () => void;
    onPause: () => void;
    onNext: () => void;
    onPrev: () => void;
  }
): void {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
    return;
  }
  try {
    if (typeof MediaMetadata !== "undefined") {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: "CueClub Live Mix",
        artwork: [
          {
            src: `https://i.ytimg.com/vi/${track.ytId}/hqdefault.jpg`,
            sizes: "480x360",
            type: "image/jpeg",
          },
        ],
      });
    }
    navigator.mediaSession.setActionHandler("play", handlers.onPlay);
    navigator.mediaSession.setActionHandler("pause", handlers.onPause);
    navigator.mediaSession.setActionHandler("nexttrack", handlers.onNext);
    navigator.mediaSession.setActionHandler("previoustrack", handlers.onPrev);
  } catch {
    // Ignore unsupported MediaSession actions
  }
}
