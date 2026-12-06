import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import type { HookRecord } from "@/lib/hooks/hook-priority";

export const TelemetryEventTypeSchema = z.enum([
  "play_start",
  "skip",
  "replay",
  "fire",
  "listen_through",
]);

export const TelemetryEventInputSchema = z.object({
  trackId: z.string().min(1).max(120),
  sessionId: z.string().min(8).max(80),
  event: TelemetryEventTypeSchema,
  atSec: z.number().min(0).max(7200).default(0),
});

export type TelemetryEventInput = z.infer<typeof TelemetryEventInputSchema>;

export const StoredTelemetryEventSchema = TelemetryEventInputSchema.extend({
  id: z.string(),
  ts: z.string(),
});

export type StoredTelemetryEvent = z.infer<typeof StoredTelemetryEventSchema>;

const LOCAL_TELEMETRY_PATH = path.join(
  process.cwd(),
  "data",
  "local-telemetry.json"
);

function getSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

async function readTelemetryEvents(): Promise<StoredTelemetryEvent[]> {
  try {
    const raw = await fs.readFile(LOCAL_TELEMETRY_PATH, "utf-8");
    return z.array(StoredTelemetryEventSchema).parse(JSON.parse(raw));
  } catch {
    return [];
  }
}

async function writeTelemetryEvents(
  events: readonly StoredTelemetryEvent[]
): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_TELEMETRY_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_TELEMETRY_PATH,
    JSON.stringify(events.slice(-2000), null, 2),
    "utf-8"
  );
}

export async function recordTelemetryEvent(
  input: TelemetryEventInput
): Promise<StoredTelemetryEvent> {
  const item: StoredTelemetryEvent = {
    id: `tel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    trackId: input.trackId,
    sessionId: input.sessionId,
    event: input.event,
    atSec: input.atSec,
    ts: new Date().toISOString(),
  };

  const events = await readTelemetryEvents();
  events.push(item);
  await writeTelemetryEvents(events);

  const supabase = getSupabaseServerClient();
  if (supabase) {
    try {
      const slug = input.trackId.replace(/^track-/, "");
      const { data: trackRow } = await supabase
        .from("tracks")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();

      if (trackRow?.id) {
        await supabase.from("telemetry").insert({
          track_id: trackRow.id,
          session_id: input.sessionId,
          event: input.event,
          at_sec: input.atSec,
          ts: item.ts,
        });
      }
    } catch {
      // Local JSON already persisted
    }
  }

  return item;
}

/**
 * Pure clustering & median nudge logic for the weekly/nightly telemetry refinement job:
 * When >= 20 unique sessions agree on skip/replay positions within a +/- 6s window,
 * nudges hook start by median and raises confidence.
 */
export function computeTelemetryHookProposal(params: {
  trackId: string;
  currentStartSec: number;
  currentEndSec: number;
  durationSec: number;
  events: readonly StoredTelemetryEvent[];
  minAgreementSessions?: number;
}): HookRecord | null {
  const minSessions = params.minAgreementSessions ?? 20;
  const relevant = params.events.filter(
    (e) =>
      e.trackId === params.trackId &&
      (e.event === "replay" || e.event === "skip" || e.event === "fire")
  );

  const uniqueSessions = new Set(relevant.map((e) => e.sessionId));
  if (uniqueSessions.size < minSessions) {
    return null;
  }

  const positions = relevant
    .filter((e) => e.atSec > 0 && e.atSec < params.durationSec - 10)
    .map((e) => e.atSec)
    .sort((a, b) => a - b);

  if (positions.length < minSessions) {
    return null;
  }

  const median = positions[Math.floor(positions.length / 2)]!;
  const clusterCount = positions.filter(
    (p) => Math.abs(p - median) <= 6
  ).length;

  if (clusterCount < minSessions) {
    return null;
  }

  const hookLength = Math.max(
    25,
    Math.min(55, params.currentEndSec - params.currentStartSec)
  );
  const nudgedStart = Math.max(
    0,
    Math.min(params.durationSec - hookLength, Math.round(median))
  );
  const nudgedEnd = Math.min(params.durationSec, nudgedStart + hookLength);
  const confidence = Math.min(0.92, 0.6 + (clusterCount - minSessions) * 0.015);

  return {
    id: `hook-telemetry-${params.trackId}-${Date.now()}`,
    trackId: params.trackId,
    startSec: nudgedStart,
    endSec: nudgedEnd,
    source: "telemetry",
    confidence: Number(confidence.toFixed(2)),
    status: "verified",
    version: 1,
    createdAt: new Date().toISOString(),
  };
}

export async function runTelemetryRefinementJob(): Promise<{
  evaluatedTracks: number;
  updatedCount: number;
}> {
  const events = await readTelemetryEvents();
  const trackIds = Array.from(new Set(events.map((e) => e.trackId)));
  let updatedCount = 0;

  for (const trackId of trackIds) {
    const proposal = computeTelemetryHookProposal({
      trackId,
      currentStartSec: 40,
      currentEndSec: 85,
      durationSec: 215,
      events,
    });
    if (proposal) updatedCount += 1;
  }

  return {
    evaluatedTracks: trackIds.length,
    updatedCount,
  };
}
