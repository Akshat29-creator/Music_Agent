import { z } from "zod";
import {
  computeFallbackHook,
  HookSourceSchema,
  HookStatusSchema,
  type HookSource,
  type HookWindow,
} from "@/lib/player/types";

export const HOOK_SOURCE_RANK: Record<HookSource, number> = {
  manual: 1,
  curated: 2,
  telemetry: 3,
  llm_guess: 4,
  fallback: 5,
};

export const HookRecordSchema = z.object({
  id: z.string().min(1),
  trackId: z.string().min(1),
  startSec: z.number().min(0),
  endSec: z.number().positive(),
  source: HookSourceSchema,
  confidence: z.number().min(0).max(1),
  status: HookStatusSchema,
  version: z.number().int().min(1),
  createdAt: z.string(),
});

export type HookRecord = z.infer<typeof HookRecordSchema>;

export const SaveManualHookInputSchema = z
  .object({
    trackId: z.string().min(1).max(120),
    startSec: z.number().min(0).max(3600),
    endSec: z.number().positive().max(3600),
  })
  .refine((data) => data.endSec >= data.startSec + 5, {
    message: "Hook window must be at least 5 seconds long",
  });

export type SaveManualHookInput = z.infer<typeof SaveManualHookInputSchema>;

/**
 * Enforces source priority:
 * 1. manual > 2. curated > 3. telemetry > 4. llm_guess > 5. fallback
 * Within the same source tier, higher version wins, then higher confidence.
 * Rule: llm_guess and fallback are ALWAYS forced to status "unverified".
 */
export function normalizeHookRecord(record: HookRecord): HookRecord {
  const forcedUnverified =
    record.source === "llm_guess" || record.source === "fallback";
  const clampedConfidence =
    record.source === "llm_guess"
      ? Math.min(record.confidence, 0.45)
      : record.source === "fallback"
        ? Math.min(record.confidence, 0.25)
        : record.confidence;

  return {
    ...record,
    status: forcedUnverified ? "unverified" : record.status,
    confidence: clampedConfidence,
  };
}

export function resolveWinningHook(
  records: readonly HookRecord[],
  durationSec: number
): HookWindow {
  if (records.length === 0) {
    return computeFallbackHook(durationSec);
  }

  const sorted = [...records].map(normalizeHookRecord).sort((a, b) => {
    const rankDiff = HOOK_SOURCE_RANK[a.source] - HOOK_SOURCE_RANK[b.source];
    if (rankDiff !== 0) return rankDiff;
    if (b.version !== a.version) return b.version - a.version;
    return b.confidence - a.confidence;
  });

  const winner = sorted[0]!;
  return {
    startSec: winner.startSec,
    endSec: winner.endSec,
    source: winner.source,
    confidence: winner.confidence,
    status: winner.status,
    version: winner.version,
  };
}
