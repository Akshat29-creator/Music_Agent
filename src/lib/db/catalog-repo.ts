import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import {
  HookRecordSchema,
  resolveWinningHook,
  type HookRecord,
  type SaveManualHookInput,
} from "@/lib/hooks/hook-priority";
import {
  CatalogTrackSchema,
  parseSeedCsv,
  type CatalogTrack,
} from "@/lib/catalog/seed-importer";
import { EXTRA_PLAYLIST_TRACKS } from "@/lib/catalog/party-playlists";
import {
  LANGUAGE_OPTIONS,
  PARTY_SONG_LISTS,
} from "@/lib/themes/mood-themes";

const LocalCatalogStoreSchema = z.object({
  tracks: z.array(CatalogTrackSchema),
  hooks: z.array(HookRecordSchema),
  harvestedMtimeMs: z.number().optional(),
});

type LocalCatalogStore = z.infer<typeof LocalCatalogStoreSchema>;

export const CatalogFilterSchema = z.object({
  lane: z.string().optional(),
  lang: z.string().optional(),
  langs: z.array(z.string()).optional(),
  mood: z.string().optional(),
  search: z.string().optional(),
  energyMin: z.number().int().min(1).max(10).optional(),
  energyMax: z.number().int().min(1).max(10).optional(),
  excludeArtists: z.array(z.string()).optional(),
});

export type CatalogFilter = z.infer<typeof CatalogFilterSchema>;

const SEED_CSV_PATH = path.join(process.cwd(), "data", "seed.csv");
const HARVESTED_PATH = path.join(process.cwd(), "data", "harvested-catalog.json");
const LOCAL_STORE_PATH = path.join(process.cwd(), "data", "local-catalog.json");

async function readHarvestedTracks(): Promise<CatalogTrack[]> {
  try {
    const raw = (await fs.readFile(HARVESTED_PATH, "utf-8")).replace(
      /^\uFEFF/,
      ""
    );
    const parsedJson: unknown = JSON.parse(raw);
    if (!Array.isArray(parsedJson)) return [];
    const valid: CatalogTrack[] = [];
    for (const item of parsedJson) {
      const res = CatalogTrackSchema.safeParse(item);
      if (res.success) valid.push(res.data);
    }
    return valid;
  } catch {
    return [];
  }
}

function getSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

async function readHarvestedMtimeMs(): Promise<number> {
  try {
    const stat = await fs.stat(HARVESTED_PATH);
    return Math.round(stat.mtimeMs);
  } catch {
    return 0;
  }
}

function enrichTrackFromHarvested(
  track: CatalogTrack,
  harvestedByYt: ReadonlyMap<string, CatalogTrack>
): CatalogTrack {
  const match = harvestedByYt.get(track.ytId);
  if (!match) return track;
  return {
    ...track,
    viewCount: match.viewCount ?? track.viewCount,
    likeCount: match.likeCount ?? track.likeCount,
    commentCount: match.commentCount ?? track.commentCount,
    qualityScore: Math.max(track.qualityScore ?? 90, match.qualityScore ?? 0),
    moodReview: match.moodReview ?? track.moodReview,
    hook:
      track.hook.source === "fallback" && match.hook.source !== "fallback"
        ? match.hook
        : track.hook,
    tags: Array.from(new Set([...track.tags, ...match.tags])),
  };
}

function resolveTrackHookWithEmbedded(
  track: CatalogTrack,
  trackHooks: readonly HookRecord[]
): CatalogTrack["hook"] {
  if (trackHooks.length === 0 && track.hook.source !== "fallback") {
    return resolveWinningHook(
      [
        {
          id: `hook-embedded-${track.id}`,
          trackId: track.id,
          startSec: track.hook.startSec,
          endSec: track.hook.endSec,
          source: track.hook.source,
          confidence: track.hook.confidence,
          status: track.hook.status,
          version: track.hook.version,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      track.durationSec
    );
  }
  return resolveWinningHook(trackHooks, track.durationSec);
}

async function readLocalStore(): Promise<LocalCatalogStore> {
  const harvestedMtimeMs = await readHarvestedMtimeMs();
  const harvested = await readHarvestedTracks();
  const minExpected = 24 + Math.min(harvested.length, 50);

  let preservedHooks: HookRecord[] = [];
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, "utf-8");
    const parsed = LocalCatalogStoreSchema.parse(JSON.parse(raw));
    preservedHooks = parsed.hooks.filter(
      (h) => h.source === "manual" || h.source === "telemetry" || h.source === "curated"
    );
    if (
      parsed.tracks.length >= minExpected &&
      (harvestedMtimeMs === 0 || parsed.harvestedMtimeMs === harvestedMtimeMs)
    ) {
      return parsed;
    }
  } catch {
    // Re-seed from seed.csv + verified playlist pack + harvested catalog
  }

  const csvText = await fs.readFile(SEED_CSV_PATH, "utf-8");
  const seeded = parseSeedCsv(csvText);
  const harvestedByYt = new Map(harvested.map((h) => [h.ytId, h]));
  const combinedHooks = [...preservedHooks, ...seeded.hooks];

  const seenIds = new Set<string>();
  const seenYt = new Set<string>();
  const combinedTracks: CatalogTrack[] = [];

  for (const t of [...seeded.tracks, ...EXTRA_PLAYLIST_TRACKS, ...harvested]) {
    if (seenIds.has(t.id) || seenYt.has(t.ytId)) continue;
    seenIds.add(t.id);
    seenYt.add(t.ytId);
    combinedTracks.push(enrichTrackFromHarvested(t, harvestedByYt));
  }

  const store: LocalCatalogStore = {
    tracks: combinedTracks,
    hooks: combinedHooks,
    harvestedMtimeMs,
  };
  await writeLocalStore(store);
  return store;
}

async function writeLocalStore(store: LocalCatalogStore): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
}

export function matchesLane(track: CatalogTrack, lane: string): boolean {
  const normalized = lane.trim().toLowerCase();
  if (!normalized || normalized === "all") return true;

  if (normalized === "diwali") {
    return (
      track.tags.includes("diwali") ||
      track.moods.includes("party") ||
      track.moods.includes("wedding")
    );
  }

  if (normalized.includes(":")) {
    const [langPart, moodPart] = normalized.split(":");
    const langMatch = !langPart || track.lang.toLowerCase() === langPart;
    const moodMatch =
      !moodPart ||
      track.moods.includes(moodPart) ||
      track.tags.includes(moodPart);
    return langMatch && moodMatch;
  }

  return (
    track.lang.toLowerCase() === normalized ||
    track.moods.includes(normalized) ||
    track.tags.includes(normalized)
  );
}

export async function queryCatalog(
  filter: CatalogFilter = {}
): Promise<CatalogTrack[]> {
  const store = await readLocalStore();
  const tracks = store.tracks.map((track) => {
    const trackHooks = store.hooks.filter((h) => h.trackId === track.id);
    return {
      ...track,
      hook: resolveTrackHookWithEmbedded(track, trackHooks),
    };
  });

  const excluded = new Set(
    (filter.excludeArtists ?? []).map((a) => a.trim().toLowerCase())
  );
  const langSet = new Set(
    (filter.langs ?? []).map((l) => l.trim().toLowerCase()).filter(Boolean)
  );
  const query = filter.search?.trim().toLowerCase() ?? "";

  return tracks.filter((t) => {
    if (filter.lane && !matchesLane(t, filter.lane)) return false;
    if (langSet.size > 0 && !langSet.has(t.lang.toLowerCase())) return false;
    if (filter.lang && t.lang.toLowerCase() !== filter.lang.toLowerCase()) {
      return false;
    }
    if (
      filter.mood &&
      !t.moods.includes(filter.mood.toLowerCase()) &&
      !t.tags.includes(filter.mood.toLowerCase())
    ) {
      return false;
    }
    if (filter.energyMin !== undefined && t.energy < filter.energyMin) {
      return false;
    }
    if (filter.energyMax !== undefined && t.energy > filter.energyMax) {
      return false;
    }
    if (excluded.has(t.artist.toLowerCase())) return false;
    if (query) {
      const haystack = `${t.title} ${t.artist} ${t.lang} ${t.moods.join(" ")} ${t.tags.join(" ")}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  }).sort((a, b) => (b.qualityScore ?? 50) - (a.qualityScore ?? 50));
}

export async function importSeedCatalog(): Promise<{
  importedCount: number;
  supabaseSynced: boolean;
}> {
  const csvText = await fs.readFile(SEED_CSV_PATH, "utf-8");
  const parsed = parseSeedCsv(csvText);

  let existingHooks: HookRecord[] = [];
  try {
    const existing = await readLocalStore();
    existingHooks = existing.hooks.filter((h) => h.source === "manual");
  } catch {
    existingHooks = [];
  }

  const mergedHooks = [...existingHooks, ...parsed.hooks];
  const harvested = await readHarvestedTracks();
  const harvestedByYt = new Map(harvested.map((h) => [h.ytId, h]));
  const enrichedSeedTracks = parsed.tracks.map((t) =>
    enrichTrackFromHarvested(t, harvestedByYt)
  );
  const seenIds = new Set(enrichedSeedTracks.map((t) => t.id));
  const seenYt = new Set(enrichedSeedTracks.map((t) => t.ytId));
  const allTracks: CatalogTrack[] = [...enrichedSeedTracks];
  for (const extra of [...EXTRA_PLAYLIST_TRACKS, ...harvested]) {
    if (seenIds.has(extra.id) || seenYt.has(extra.ytId)) continue;
    seenIds.add(extra.id);
    seenYt.add(extra.ytId);
    allTracks.push(extra);
  }
  const refreshedTracks = allTracks.map((track) => {
    const trackHooks = mergedHooks.filter((h) => h.trackId === track.id);
    return {
      ...track,
      hook: resolveTrackHookWithEmbedded(track, trackHooks),
    };
  });

  const harvestedMtimeMs = await readHarvestedMtimeMs();
  await writeLocalStore({ tracks: refreshedTracks, hooks: mergedHooks, harvestedMtimeMs });

  // Sync to Supabase if configured (best-effort)
  let supabaseSynced = false;
  const supabase = getSupabaseServerClient();
  if (supabase) {
    try {
      const { error } = await supabase.from("tracks").upsert(
        refreshedTracks.map((t) => ({
          slug: t.slug,
          title: t.title,
          artist: t.artist,
          year: t.year,
          lang: t.lang,
          moods: t.moods,
          tags: t.tags,
          bpm: t.bpm,
          camelot_key: t.camelotKey,
          energy: t.energy,
          yt_id: t.ytId,
          alt_yt_ids: t.altYtIds,
          embeddable: t.embeddable,
          version_label: t.versionLabel,
          duration_sec: t.durationSec,
          view_count: t.viewCount ?? null,
          like_count: t.likeCount ?? null,
          comment_count: t.commentCount ?? null,
          quality_score: t.qualityScore ?? 50,
          mood_review: t.moodReview ?? null,
        })),
        { onConflict: "slug" }
      );
      supabaseSynced = !error;
    } catch {
      supabaseSynced = false;
    }
  }

  return { importedCount: refreshedTracks.length, supabaseSynced };
}

export async function getTrackHooks(trackId: string): Promise<{
  track: CatalogTrack | null;
  winningHook: CatalogTrack["hook"] | null;
  history: HookRecord[];
}> {
  const store = await readLocalStore();
  const track = store.tracks.find((t) => t.id === trackId) ?? null;
  if (!track) return { track: null, winningHook: null, history: [] };

  const history = store.hooks
    .filter((h) => h.trackId === trackId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const winningHook = resolveWinningHook(history, track.durationSec);
  return {
    track: { ...track, hook: winningHook },
    winningHook,
    history,
  };
}

export async function saveManualHook(input: SaveManualHookInput): Promise<{
  track: CatalogTrack;
  winningHook: CatalogTrack["hook"];
  history: HookRecord[];
}> {
  const store = await readLocalStore();
  const trackIdx = store.tracks.findIndex((t) => t.id === input.trackId);
  if (trackIdx === -1) {
    throw new Error(`Track not found: ${input.trackId}`);
  }

  const track = store.tracks[trackIdx]!;
  const clampedStart = Math.max(0, Math.min(input.startSec, track.durationSec - 5));
  const clampedEnd = Math.min(
    track.durationSec,
    Math.max(clampedStart + 5, input.endSec)
  );

  const existingManual = store.hooks.filter(
    (h) => h.trackId === track.id && h.source === "manual"
  );
  const nextVersion =
    existingManual.reduce((max, h) => Math.max(max, h.version), 0) + 1;

  const newRecord: HookRecord = {
    id: `hook-manual-${track.slug}-v${nextVersion}-${Date.now()}`,
    trackId: track.id,
    startSec: Number(clampedStart.toFixed(1)),
    endSec: Number(clampedEnd.toFixed(1)),
    source: "manual",
    confidence: 1,
    status: "verified",
    version: nextVersion,
    createdAt: new Date().toISOString(),
  };

  const nextHooks = [newRecord, ...store.hooks];
  const trackHooks = nextHooks.filter((h) => h.trackId === track.id);
  const winningHook = resolveWinningHook(trackHooks, track.durationSec);
  const updatedTrack: CatalogTrack = { ...track, hook: winningHook };

  const nextTracks = [...store.tracks];
  nextTracks[trackIdx] = updatedTrack;

  await writeLocalStore({ tracks: nextTracks, hooks: nextHooks });

  return {
    track: updatedTrack,
    winningHook,
    history: trackHooks.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

export async function appendHarvestedTracks(
  newTracks: readonly CatalogTrack[]
): Promise<{ addedCount: number; totalCount: number }> {
  const store = await readLocalStore();
  const seenIds = new Set(store.tracks.map((t) => t.id));
  const seenYt = new Set(store.tracks.map((t) => t.ytId));
  const added: CatalogTrack[] = [];

  for (const t of newTracks) {
    if (seenIds.has(t.id) || seenYt.has(t.ytId)) continue;
    seenIds.add(t.id);
    seenYt.add(t.ytId);
    added.push(t);
  }

  if (added.length > 0) {
    await writeLocalStore({
      tracks: [...store.tracks, ...added],
      hooks: store.hooks,
    });
  }

  return {
    addedCount: added.length,
    totalCount: store.tracks.length + added.length,
  };
}

export interface CatalogStats {
  readonly total: number;
  readonly byLanguage: Record<string, number>;
  readonly byListSlug: Record<string, number>;
}

export async function getCatalogStats(): Promise<CatalogStats> {
  const tracks = await queryCatalog();
  const byLanguage: Record<string, number> = {};
  for (const langOpt of LANGUAGE_OPTIONS) {
    byLanguage[langOpt.id] = tracks.filter((t) =>
      langOpt.matchLangs.includes(t.lang.toLowerCase())
    ).length;
  }

  const byListSlug: Record<string, number> = {};
  for (const list of PARTY_SONG_LISTS) {
    byListSlug[list.slug] = tracks.filter((t) =>
      matchesLane(t, list.laneQuery)
    ).length;
  }

  return {
    total: tracks.length,
    byLanguage,
    byListSlug,
  };
}
