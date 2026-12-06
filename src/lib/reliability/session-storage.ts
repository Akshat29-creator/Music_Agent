import { z } from "zod";
import { DemoTrackSchema, type DemoTrack } from "@/lib/player/types";

export const RESUME_WINDOW_MS = 6 * 60 * 60 * 1000; // 6 hours
const STORAGE_KEY = "cueclub_last_set_v1";

export const LastSetSnapshotSchema = z.object({
  slug: z.string(),
  setName: z.string(),
  vibe: z.string(),
  lane: z.string(),
  currentIndex: z.number().int().min(0),
  tracks: z.array(DemoTrackSchema),
  savedAt: z.number(),
});

export type LastSetSnapshot = z.infer<typeof LastSetSnapshotSchema>;

export function saveLastSet(data: {
  slug: string;
  setName: string;
  vibe: string;
  lane: string;
  currentIndex: number;
  tracks: readonly DemoTrack[];
}): void {
  if (typeof window === "undefined") return;
  try {
    const payload: LastSetSnapshot = {
      slug: data.slug,
      setName: data.setName,
      vibe: data.vibe,
      lane: data.lane,
      currentIndex: data.currentIndex,
      tracks: [...data.tracks],
      savedAt: Date.now(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadValidLastSet(now = Date.now()): LastSetSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = LastSetSnapshotSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    if (now - parsed.data.savedAt > RESUME_WINDOW_MS) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}
