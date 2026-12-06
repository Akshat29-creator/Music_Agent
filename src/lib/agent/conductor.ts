import { z } from "zod";
import { matchesLane } from "@/lib/db/catalog-repo";
import type { CatalogTrack } from "@/lib/catalog/seed-importer";
import type { DemoTrack } from "@/lib/player/types";
import { resolveMoodTheme } from "@/lib/themes/mood-themes";
import { buildRuleCompliantPlan, extractCommandDirectives } from "./dj-rules";
import { rankTracksByVibe } from "./embeddings";
import {
  balanceMultiLangTopPool,
  isTrackSadOrMismatchedForMood,
} from "./selector";
import {
  AgentPlanSchema,
  type AgentPlan,
  type AgentRequest,
} from "./schemas";
import { toolQueryCatalog } from "./tools";

const INDIAN_TASTE_SYSTEM_PROMPT = `You are CueClub's DJ Conductor.
CRITICAL RULES:
- You ONLY conduct from tracks returned in the candidate shortlist. NEVER invent songs, artists, BPMs, or hook timestamps.
- Understand Hinglish & Indian party cues:
  * "aunties ke liye kuch lagao" / "family" / "sangeet" -> favor tracks tagged aunty-safe, wedding, sangeet, 90s retro sing-alongs.
  * "thoda retro" -> favor 1990s-2000s classics (Chaiyya Chaiyya, Tunak Tunak Tun, Mundian To Bach Ke).
  * "haldi" / "diwali" -> festive Punjabi + Bollywood dance energy.
  * "no more <artist>" -> strictly exclude that artist.
  * "slow it down" -> drop energy by 3 points for the requested number of songs.
- Output ONLY valid JSON matching the schema: { "setName": string, "lane": string, "selectedIds": string[] }.`;

const LlmSelectionSchema = z.object({
  setName: z.string().min(1).max(120).optional(),
  lane: z.string().min(1).max(80).optional(),
  selectedIds: z.array(z.string()).default([]),
});

const OllamaChatResponseSchema = z.object({
  message: z
    .object({
      content: z.string(),
    })
    .optional(),
});

async function tryOllamaConduct(
  req: AgentRequest,
  candidateList: readonly { id: string; title: string; artist: string; lang: string; bpm: number; e: number }[],
  timeoutMs = 2500
): Promise<{
  setName?: string;
  lane?: string;
  selectedIds: string[];
} | null> {
  const baseUrl = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL ?? "qwen3:8b-q4_K_M";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        stream: false,
        think: false,
        keep_alive: "15m",
        options: {
          temperature: 0.2,
          num_ctx: 2048,
          num_predict: 180,
        },
        format: {
          type: "object",
          properties: {
            setName: { type: "string" },
            lane: { type: "string" },
            selectedIds: {
              type: "array",
              items: { type: "string" },
            },
          },
          required: ["setName", "lane", "selectedIds"],
        },
        messages: [
          { role: "system", content: INDIAN_TASTE_SYSTEM_PROMPT },
          {
            role: "user",
            content: JSON.stringify({
              mode: req.mode,
              prompt: req.prompt,
              lane: req.lane,
              energyBand: req.energyBand,
              targetCount: Math.min(12, req.targetCount),
              candidates: candidateList,
            }),
          },
        ],
      }),
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const rawJson: unknown = await res.json();
    const chatParsed = OllamaChatResponseSchema.safeParse(rawJson);
    const content = chatParsed.data?.message?.content;
    if (!content) return null;

    const jsonContent: unknown = JSON.parse(content);
    const selection = LlmSelectionSchema.safeParse(jsonContent);
    if (!selection.success) return null;

    return {
      setName: selection.data.setName,
      lane: selection.data.lane,
      selectedIds: selection.data.selectedIds,
    };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

export interface ConductResult {
  readonly plan: AgentPlan;
  readonly steps: readonly string[];
}

function filterTracksByModeAndMood(
  tracks: readonly CatalogTrack[],
  req: AgentRequest,
  directives: ReturnType<typeof extractCommandDirectives>
): { filtered: CatalogTrack[]; filterLabel: string } {
  let pool = [...tracks];
  const labels: string[] = [];

  // 1. Strict multi-language filter when user picked languages
  if (req.langs.length > 0) {
    const langSet = new Set(req.langs.map((l) => l.toLowerCase()));
    const langMatches = pool.filter((t) => langSet.has(t.lang.toLowerCase()));
    if (langMatches.length >= 6) {
      pool = langMatches;
      labels.push(`langs(${req.langs.join(",")})`);
    }
  } else if (directives.lessPunjabi) {
    const nonPunjabi = pool.filter((t) => t.lang.toLowerCase() !== "punjabi");
    if (nonPunjabi.length >= 10) {
      pool = nonPunjabi;
      labels.push("less-punjabi");
    }
  }

  // 2. Primary Mood Gate first when explicit moodId exists; fallback to lane only when needed
  let matchedByMoodId = false;
  if (req.moodId) {
    const byMoodTag = pool.filter(
      (t) => t.tags.includes(req.moodId!) || t.moods.includes(req.moodId!)
    );
    if (byMoodTag.length >= 6) {
      pool = byMoodTag;
      labels.push(`moodId(${req.moodId})`);
      matchedByMoodId = true;
    }
  }

  if (!matchedByMoodId && req.lane && req.lane !== "all") {
    if (req.langs.length > 0 && req.lane.includes(":")) {
      const moodPart = req.lane.split(":")[1];
      if (moodPart) {
        const moodMatches = pool.filter(
          (t) =>
            t.moods.includes(moodPart) ||
            t.tags.includes(moodPart) ||
            (req.moodId ? t.tags.includes(req.moodId) : false)
        );
        if (moodMatches.length >= 8) {
          pool = moodMatches;
          labels.push(`mood(${moodPart})`);
        }
      }
    } else {
      const laneMatches = pool.filter((t) => matchesLane(t, req.lane));
      if (laneMatches.length >= 8) {
        pool = laneMatches;
        labels.push(`lane(${req.lane})`);
      } else if (req.lane.includes(":")) {
        const moodPart = req.lane.split(":")[1];
        if (moodPart) {
          const moodMatches = pool.filter(
            (t) => t.moods.includes(moodPart) || t.tags.includes(moodPart)
          );
          if (moodMatches.length >= 8) {
            pool = moodMatches;
            labels.push(`mood(${moodPart})`);
          }
        }
      }
    }
  }

  // 3. Explicit Era / Crowd Filter ("latest", "retro", "aunty-safe")
  if (req.era === "latest") {
    const latest = pool.filter((t) => t.year >= 2019);
    if (latest.length >= 8) {
      pool = latest;
      labels.push("era>=2019");
    }
  } else if (req.era === "retro" || directives.preferRetro) {
    const retro = pool.filter(
      (t) => t.moods.includes("retro") || t.tags.includes("retro") || t.year <= 2012
    );
    if (retro.length >= 6) {
      pool = retro;
      labels.push("retro");
    }
  }
  if (req.era === "aunty-safe" || directives.preferAuntySafe) {
    const aunty = pool.filter((t) => t.tags.includes("aunty-safe"));
    if (aunty.length >= 6) {
      pool = aunty;
      labels.push("aunty-safe");
    }
  }

  // 4. Strict Energy Band / "More energy" / "Only Bangers" / "Warming Up" / "Slow down"
  if (req.peakNow || directives.moreEnergy || req.energyBand === "bangers") {
    const high = pool.filter((t) => t.energy >= 8);
    if (high.length >= 4) {
      pool = high;
      labels.push("energy>=8");
    }
  } else if (req.energyBand === "peak") {
    const peak = pool.filter((t) => t.energy >= 7);
    if (peak.length >= 4) {
      pool = peak;
      labels.push("energy>=7");
    }
  } else if (req.energyBand === "chill" || directives.slowDownCount > 0) {
    const chill = pool.filter((t) => t.energy <= 6);
    if (chill.length >= 4) {
      pool = chill;
      labels.push("energy<=6");
    }
  }

  // 5. Anti-clash mood protection: never leak sad heartbreak ballads into festive/party sets
  const nonSad = pool.filter(
    (t) => !isTrackSadOrMismatchedForMood(t, req.moodId ?? req.lane)
  );
  if (nonSad.length >= 8) {
    pool = nonSad;
    labels.push("mood-safe");
  }

  return {
    filtered: pool.length > 0 ? pool : [...tracks],
    filterLabel: labels.join(" · ") || "catalog-wide",
  };
}

/**
 * Fast deterministic mood-matched opening plan (< 30ms) used for instant SSR page loads
 * so /play opens immediately with exact mood, language, and energy tracks.
 */
export async function conductQuickOpeningSet(
  req: AgentRequest
): Promise<{ plan: AgentPlan; tracks: DemoTrack[] }> {
  const directives = extractCommandDirectives(req.prompt);
  const allTracks = await toolQueryCatalog({
    excludeArtists: directives.excludeArtists,
  });
  const { filtered } = filterTracksByModeAndMood(allTracks, req, directives);
  const ranked = await rankTracksByVibe(req.prompt, filtered, {
    timeoutMs: 1, // pure lexical + YT Music quality instant sort for SSR
    moodId: req.moodId ?? req.lane,
    energyBand: req.energyBand,
    era: req.era,
    recentTrackIds: req.recentTrackIds,
  });
  const balancedPool = balanceMultiLangTopPool(ranked, req.langs, 90);

  const effectiveCurve =
    req.energyBand === "bangers"
      ? [9, 9, 10, 10, 10, 9, 9, 8]
      : req.energyBand === "chill"
        ? [3, 4, 4, 5, 5, 6, 5, 4]
        : req.energyCurve;

  const planned = buildRuleCompliantPlan({
    catalog: balancedPool,
    candidateOrderIds: balancedPool.map((t) => t.id),
    targetCount: req.targetCount,
    energyCurve: effectiveCurve,
    excludeArtists: directives.excludeArtists,
    recentTrackIds: req.recentTrackIds,
    prompt: req.prompt,
    peakNow: req.peakNow,
    moodId: req.moodId ?? req.lane,
    energyBand: req.energyBand,
  });

  const byId = new Map(allTracks.map((t) => [t.id, t]));
  const hydrated = planned
    .map((pt) => {
      const t = byId.get(pt.id);
      if (!t) return null;
      return {
        ...t,
        transition: pt.transition,
        overlapSec: pt.overlapSec,
        reason: pt.reason,
        rulesApplied: pt.rulesApplied,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const plan = AgentPlanSchema.parse({
    setName: req.moodId
      ? `${req.moodId.toUpperCase()} Live Mix`
      : `${req.lane} Live Mix`,
    lane: req.lane,
    energyCurve: effectiveCurve,
    tracks: planned,
    dedication: directives.dedication,
    excludedArtists: directives.excludeArtists,
    providerUsed: "deterministic",
  });

  return { plan, tracks: hydrated };
}

export async function conductSetPlan(req: AgentRequest): Promise<ConductResult> {
  const steps: string[] = [];
  const directives = extractCommandDirectives(req.prompt);
  const combinedExcludes = Array.from(
    new Set([...req.excludeArtists, ...directives.excludeArtists])
  );

  steps.push("query_catalog -> loading verified & harvested tracks");
  const allTracks = await toolQueryCatalog({
    excludeArtists: combinedExcludes,
  });

  const { filtered, filterLabel } = filterTracksByModeAndMood(
    allTracks,
    req,
    directives
  );
  steps.push(`mood_gate -> ${filtered.length} matching tracks (${filterLabel})`);

  steps.push("youtube-music & reviews -> scoring top crowd favorites for mood");
  const rankedTracks = await rankTracksByVibe(req.prompt, filtered, {
    timeoutMs: 900,
    maxEmbedCandidates: 28,
    moodId: req.moodId ?? req.lane,
    energyBand: req.energyBand,
    era: req.era,
    recentTrackIds: req.recentTrackIds,
  });
  const balancedPool = balanceMultiLangTopPool(rankedTracks, req.langs, 90);

  const shortlist = balancedPool.slice(0, 18).map((t) => ({
    id: t.id,
    title: t.title,
    artist: t.artist,
    lang: t.lang,
    bpm: t.bpm,
    e: t.energy,
  }));

  let providerUsed: "ollama" | "claude" | "deterministic" = "deterministic";
  let llmCandidateIds: string[] = balancedPool.map((t) => t.id);
  let setName = req.peakNow
    ? "Peak Hour Surge"
    : directives.preferAuntySafe
      ? "Family & Sangeet Crowd Pleasers"
      : req.moodId
        ? `${req.moodId.toUpperCase()} Live Mix`
        : `${req.lane} Live Mix`;

  if (process.env.CUECLUB_DISABLE_OLLAMA !== "1") {
    steps.push("conductor -> querying Ollama structured planner");
    const ollamaResult = await tryOllamaConduct(req, shortlist, 2500);
    if (ollamaResult && ollamaResult.selectedIds.length > 0) {
      providerUsed = "ollama";
      llmCandidateIds = ollamaResult.selectedIds;
      if (ollamaResult.setName) setName = ollamaResult.setName;
    }
  }

  const moodTheme = req.moodId ? resolveMoodTheme(req.moodId) : null;
  const effectiveEnergyBand = req.energyBand ?? moodTheme?.energyBand;
  const effectiveCurve =
    req.peakNow || directives.moreEnergy
      ? [9, 9, 10, 10, 10, 9, 9, 8]
      : directives.slowDownCount > 0 || effectiveEnergyBand === "chill"
        ? [3, 4, 4, 5, 5, 6, 5, 4]
        : effectiveEnergyBand === "bangers"
          ? [9, 9, 10, 10, 10, 9, 9, 8]
          : req.energyCurve.join(",") === "4,5,6,8,9,10,8,6" && moodTheme
            ? [...moodTheme.defaultCurve]
            : req.energyCurve;

  steps.push(
    "dj-rules -> enforcing Camelot ±1, BPM ±12%, max 2 same artist & energy curve"
  );
  const plannedTracks = buildRuleCompliantPlan({
    catalog: balancedPool,
    candidateOrderIds: llmCandidateIds,
    targetCount: req.targetCount,
    energyCurve: effectiveCurve,
    excludeArtists: combinedExcludes,
    recentTrackIds: [...req.lockedTrackIds, ...req.recentTrackIds],
    prompt: req.prompt,
    peakNow: req.peakNow,
    moodId: req.moodId ?? req.lane,
    energyBand: effectiveEnergyBand,
  });

  const plan = AgentPlanSchema.parse({
    setName,
    lane: req.lane,
    energyCurve: effectiveCurve,
    tracks: plannedTracks,
    dedication: directives.dedication,
    excludedArtists: combinedExcludes,
    providerUsed,
  });

  return { plan, steps };
}
