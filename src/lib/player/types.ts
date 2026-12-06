import { z } from "zod";

export const DeckIdSchema = z.enum(["A", "B"]);
export type DeckId = z.infer<typeof DeckIdSchema>;

export const TransitionTypeSchema = z.enum([
  "pro-blend",
  "blend",
  "drop-swap",
  "dip",
  "beat-cut",
]);
export type TransitionType = z.infer<typeof TransitionTypeSchema>;

export const CutModeSchema = z.enum(["tight", "club", "standard", "full"]);
export type CutMode = z.infer<typeof CutModeSchema>;

export const HookSourceSchema = z.enum([
  "manual",
  "curated",
  "telemetry",
  "llm_guess",
  "fallback",
]);
export type HookSource = z.infer<typeof HookSourceSchema>;

export const HookStatusSchema = z.enum(["verified", "unverified"]);
export type HookStatus = z.infer<typeof HookStatusSchema>;

export const HookWindowSchema = z.object({
  startSec: z.number().min(0),
  endSec: z.number().positive(),
  source: HookSourceSchema,
  confidence: z.number().min(0).max(1),
  status: HookStatusSchema,
  version: z.number().int().min(1),
});
export type HookWindow = z.infer<typeof HookWindowSchema>;

export const DemoTrackSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  artist: z.string().min(1),
  year: z.number().int(),
  lang: z.string().min(1),
  moods: z.array(z.string()),
  bpm: z.number().positive(),
  camelotKey: z.string().min(2),
  energy: z.number().int().min(1).max(10),
  ytId: z.string().min(1),
  altYtIds: z.array(z.string()),
  durationSec: z.number().positive(),
  hook: HookWindowSchema,
  transition: TransitionTypeSchema.default("blend"),
  overlapSec: z.number().min(4).max(10).default(6),
  reason: z.string().optional(),
  rulesApplied: z.array(z.string()).optional(),
  viewCount: z.number().nonnegative().optional(),
  likeCount: z.number().nonnegative().optional(),
  commentCount: z.number().nonnegative().optional(),
  qualityScore: z.number().min(0).max(100).optional(),
  moodReview: z.string().max(240).optional(),
});
export type DemoTrack = z.infer<typeof DemoTrackSchema>;

export type PlayerPlaybackState =
  | "unstarted"
  | "ended"
  | "playing"
  | "paused"
  | "buffering"
  | "cued";

export type PlayerEvent =
  | { type: "ready"; deck: DeckId }
  | { type: "state"; deck: DeckId; state: PlayerPlaybackState }
  | { type: "ad_detected"; deck: DeckId; expectedId: string; actualId: string | null }
  | { type: "embed_blocked"; deck: DeckId; videoId: string; code: number }
  | { type: "error"; deck: DeckId; videoId: string; code: number }
  | { type: "seek_rejected"; deck: DeckId; targetSec: number; actualSec: number };

export interface CueResult {
  readonly ok: boolean;
  readonly reason?: "ad_detected" | "embed_blocked" | "timeout" | "error";
  readonly code?: number;
}

export interface PlayerProvider {
  readonly name: "youtube" | "spotify";
  init(containers: { deckA: HTMLElement; deckB?: HTMLElement }): Promise<void>;
  cue(
    deck: DeckId,
    videoId: string,
    startSeconds: number,
    expectedDurationSec?: number
  ): Promise<CueResult>;
  play(deck: DeckId): Promise<void>;
  pause(deck: DeckId): Promise<void>;
  stop(deck: DeckId): Promise<void>;
  seekTo(deck: DeckId, seconds: number): Promise<boolean>;
  setVolume(deck: DeckId, volume01: number): void;
  mute(deck: DeckId): void;
  unMute(deck: DeckId): void;
  getTime(deck: DeckId): number;
  getDuration(deck: DeckId): number;
  getVideoId(deck: DeckId): string | null;
  onEvent(listener: (event: PlayerEvent) => void): () => void;
  destroy(): void;
}

/**
 * Fallback hook calculator per hook-studio skill:
 * start at 20% of duration, length 45s (clamped to duration). Always marked unverified.
 */
export function computeFallbackHook(durationSec: number): HookWindow {
  const safeDuration = Math.max(15, durationSec);
  const startSec = Math.round(safeDuration * 0.2);
  const endSec = Math.min(safeDuration, startSec + 45);
  return {
    startSec,
    endSec: Math.max(startSec + 10, endSec),
    source: "fallback",
    confidence: 0.2,
    status: "unverified",
    version: 1,
  };
}
