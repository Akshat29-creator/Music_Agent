import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { DemoTrackSchema, type DemoTrack } from "@/lib/player/types";
import { sanitizeText } from "@/lib/security/sanitize";

export const CrowdRequestStatusSchema = z.enum([
  "pending",
  "approved",
  "rejected",
  "played",
]);

export const CrowdRequestSchema = z.object({
  id: z.string(),
  setSlug: z.string(),
  trackId: z.string(),
  trackTitle: z.string(),
  trackArtist: z.string(),
  guestName: z.string(),
  dedication: z.string().nullable(),
  votes: z.number().int().min(0),
  status: CrowdRequestStatusSchema,
  createdAt: z.string(),
});

export type CrowdRequest = z.infer<typeof CrowdRequestSchema>;

export const SavedSetSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  lane: z.string(),
  vibe: z.string(),
  tracks: z.array(DemoTrackSchema),
  energyCurve: z.array(z.number().int().min(1).max(10)),
  currentIndex: z.number().int().min(0).default(0),
  fireCount: z.number().int().min(0).default(0),
  skipVotes: z.number().int().min(0).default(0),
  dedication: z
    .object({
      to: z.string(),
      message: z.string().optional(),
    })
    .nullable()
    .default(null),
  startedAt: z.string(),
  updatedAt: z.string(),
});

export type SavedSet = z.infer<typeof SavedSetSchema>;

const LocalSetsStoreSchema = z.object({
  sets: z.record(z.string(), SavedSetSchema),
  requests: z.array(CrowdRequestSchema),
});

type LocalSetsStore = z.infer<typeof LocalSetsStoreSchema>;

const LOCAL_SETS_PATH = path.join(process.cwd(), "data", "local-sets.json");
const MAX_LOCAL_SETS = 30;
const MAX_LOCAL_REQUESTS = 200;

let cachedStore: LocalSetsStore | null = null;
let cachedMtimeMs = -1;

function getSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

async function readStore(): Promise<LocalSetsStore> {
  try {
    const stat = await fs.stat(LOCAL_SETS_PATH);
    if (cachedStore && stat.mtimeMs === cachedMtimeMs) {
      return cachedStore;
    }
    const raw = await fs.readFile(LOCAL_SETS_PATH, "utf-8");
    const parsed = LocalSetsStoreSchema.parse(JSON.parse(raw));
    cachedStore = parsed;
    cachedMtimeMs = stat.mtimeMs;
    return parsed;
  } catch {
    return { sets: {}, requests: [] };
  }
}

function cloneStore(store: LocalSetsStore): LocalSetsStore {
  return {
    sets: { ...store.sets },
    requests: [...store.requests],
  };
}

function pruneStore(store: LocalSetsStore, preserveSlug?: string): LocalSetsStore {
  const requests = store.requests.slice(0, MAX_LOCAL_REQUESTS);
  const slugsWithRequests = new Set(requests.map((r) => r.setSlug));
  if (preserveSlug) slugsWithRequests.add(preserveSlug);

  const entries = Object.entries(store.sets);
  if (entries.length <= MAX_LOCAL_SETS) {
    return { sets: store.sets, requests };
  }

  // Keep sets with crowd activity + most recently updated sets within budget
  const sorted = [...entries].sort(([, a], [, b]) => {
    const aPinned = slugsWithRequests.has(a.slug) ? 1 : 0;
    const bPinned = slugsWithRequests.has(b.slug) ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;
    return b.updatedAt.localeCompare(a.updatedAt);
  });

  const keptSets: Record<string, SavedSet> = {};
  for (const [slug, value] of sorted.slice(0, MAX_LOCAL_SETS)) {
    keptSets[slug] = value;
  }
  return { sets: keptSets, requests };
}

let storeMutex: Promise<void> = Promise.resolve();

async function withStoreWrite<T>(
  mutator: (store: LocalSetsStore) => T | Promise<T>,
  preserveSlug?: string
): Promise<T> {
  let result!: T;
  storeMutex = storeMutex
    .catch(() => {})
    .then(async () => {
      const current = cloneStore(await readStore());
      result = await mutator(current);
      const next = pruneStore(current, preserveSlug);
      await fs.mkdir(path.dirname(LOCAL_SETS_PATH), { recursive: true });
      await fs.writeFile(LOCAL_SETS_PATH, JSON.stringify(next), "utf-8");
      try {
        const stat = await fs.stat(LOCAL_SETS_PATH);
        cachedMtimeMs = stat.mtimeMs;
      } catch {
        cachedMtimeMs = Date.now();
      }
      cachedStore = next;
    });
  await storeMutex;
  return result;
}

export function makeSetSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 28);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${base || "cueclub"}-${rand}`;
}

export async function saveOrUpdateSet(input: {
  slug?: string;
  name: string;
  lane: string;
  vibe: string;
  tracks: readonly DemoTrack[];
  energyCurve: readonly number[];
  currentIndex?: number;
  fireCount?: number;
  skipVotes?: number;
  dedication?: { to: string; message?: string } | null;
}): Promise<SavedSet> {
  const now = new Date().toISOString();
  const slug = input.slug ? sanitizeText(input.slug, 64) : makeSetSlug(input.name);

  const saved = await withStoreWrite((store) => {
    const existing = store.sets[slug];
    const next: SavedSet = {
      id: existing?.id ?? `set-${slug}`,
      slug,
      name: sanitizeText(input.name, 120),
      lane: sanitizeText(input.lane, 80),
      vibe: sanitizeText(input.vibe, 500),
      tracks: [...input.tracks],
      energyCurve: [...input.energyCurve],
      currentIndex: input.currentIndex ?? existing?.currentIndex ?? 0,
      fireCount: Math.max(input.fireCount ?? 0, existing?.fireCount ?? 0),
      skipVotes: Math.max(input.skipVotes ?? 0, existing?.skipVotes ?? 0),
      dedication:
        input.dedication !== undefined
          ? input.dedication
          : existing?.dedication ?? null,
      startedAt: existing?.startedAt ?? now,
      updatedAt: now,
    };
    store.sets[slug] = next;
    return next;
  }, slug);

  const supabase = getSupabaseServerClient();
  if (supabase) {
    try {
      await supabase.from("sets").upsert(
        {
          share_slug: saved.slug,
          name: saved.name,
          lane: saved.lane,
          plan_json: {
            vibe: saved.vibe,
            tracks: saved.tracks,
            energyCurve: saved.energyCurve,
            currentIndex: saved.currentIndex,
            fireCount: saved.fireCount,
            skipVotes: saved.skipVotes,
            dedication: saved.dedication,
          },
        },
        { onConflict: "share_slug" }
      );
    } catch {
      // Non-fatal fallback
    }
  }

  return saved;
}

export async function getSetBySlug(slug: string): Promise<SavedSet | null> {
  const cleanSlug = sanitizeText(slug, 64);
  const store = await readStore();
  if (store.sets[cleanSlug]) {
    return store.sets[cleanSlug]!;
  }

  const supabase = getSupabaseServerClient();
  if (supabase) {
    try {
      const { data } = await supabase
        .from("sets")
        .select("*")
        .eq("share_slug", cleanSlug)
        .maybeSingle();
      if (data && data.plan_json) {
        const plan = data.plan_json as Record<string, unknown>;
        return SavedSetSchema.parse({
          id: String(data.id),
          slug: String(data.share_slug),
          name: String(data.name),
          lane: String(data.lane),
          vibe: typeof plan.vibe === "string" ? plan.vibe : String(data.name),
          tracks: Array.isArray(plan.tracks) ? plan.tracks : [],
          energyCurve: Array.isArray(plan.energyCurve)
            ? plan.energyCurve
            : [5, 7, 8, 9],
          currentIndex:
            typeof plan.currentIndex === "number" ? plan.currentIndex : 0,
          fireCount: typeof plan.fireCount === "number" ? plan.fireCount : 0,
          skipVotes: typeof plan.skipVotes === "number" ? plan.skipVotes : 0,
          dedication:
            (plan.dedication as { to: string; message?: string } | null) ?? null,
          startedAt: String(data.created_at),
          updatedAt: String(data.created_at),
        });
      }
    } catch {
      return null;
    }
  }

  return null;
}

export async function listCrowdRequests(slug: string): Promise<CrowdRequest[]> {
  const cleanSlug = sanitizeText(slug, 64);
  const store = await readStore();
  return store.requests
    .filter((r) => r.setSlug === cleanSlug)
    .sort((a, b) => b.votes - a.votes || b.createdAt.localeCompare(a.createdAt));
}

export async function addCrowdRequest(input: {
  slug: string;
  trackId: string;
  trackTitle: string;
  trackArtist: string;
  guestName: string;
  dedication: string | null;
}): Promise<CrowdRequest> {
  const cleanSlug = sanitizeText(input.slug, 64);

  return withStoreWrite((store) => {
    const reqItem: CrowdRequest = {
      id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      setSlug: cleanSlug,
      trackId: sanitizeText(input.trackId, 120),
      trackTitle: sanitizeText(input.trackTitle, 140),
      trackArtist: sanitizeText(input.trackArtist, 140),
      guestName: sanitizeText(input.guestName || "Guest", 50) || "Guest",
      dedication: input.dedication ? sanitizeText(input.dedication, 160) : null,
      votes: 1,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    store.requests.unshift(reqItem);
    return reqItem;
  }, cleanSlug);
}

export async function upvoteCrowdRequest(requestId: string): Promise<CrowdRequest | null> {
  return withStoreWrite((store) => {
    const idx = store.requests.findIndex((r) => r.id === requestId);
    if (idx === -1) return null;
    const updated: CrowdRequest = {
      ...store.requests[idx]!,
      votes: store.requests[idx]!.votes + 1,
    };
    store.requests[idx] = updated;
    return updated;
  });
}

export async function moderateCrowdRequest(
  requestId: string,
  status: z.infer<typeof CrowdRequestStatusSchema>
): Promise<CrowdRequest | null> {
  return withStoreWrite((store) => {
    const idx = store.requests.findIndex((r) => r.id === requestId);
    if (idx === -1) return null;
    const updated: CrowdRequest = {
      ...store.requests[idx]!,
      status,
    };
    store.requests[idx] = updated;
    return updated;
  });
}

export async function incrementCrowdReaction(
  slug: string,
  kind: "fire" | "skip_vote"
): Promise<SavedSet> {
  const cleanSlug = sanitizeText(slug, 64);
  const now = new Date().toISOString();

  return withStoreWrite((store) => {
    const existing = store.sets[cleanSlug] ?? {
      id: `set-${cleanSlug}`,
      slug: cleanSlug,
      name: "CueClub Live Set",
      lane: "punjabi:party",
      vibe: "Live Party Floor",
      tracks: [],
      energyCurve: [5, 7, 8, 9],
      currentIndex: 0,
      fireCount: 0,
      skipVotes: 0,
      dedication: null,
      startedAt: now,
      updatedAt: now,
    };

    const updated: SavedSet = {
      ...existing,
      fireCount: kind === "fire" ? existing.fireCount + 1 : existing.fireCount,
      skipVotes:
        kind === "skip_vote" ? existing.skipVotes + 1 : existing.skipVotes,
      updatedAt: now,
    };
    store.sets[cleanSlug] = updated;
    return updated;
  }, cleanSlug);
}
