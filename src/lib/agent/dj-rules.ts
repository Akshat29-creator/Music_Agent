import type { CatalogTrack } from "@/lib/catalog/seed-importer";
import { resolveAutoCutPolicy } from "@/lib/player/auto-cut";
import type { PlannedTrack } from "./schemas";
import { getMoodPlaylistRank } from "./selector";

interface CamelotCoord {
  readonly num: number;
  readonly letter: "A" | "B";
}

export function parseCamelot(key: string): CamelotCoord | null {
  const match = /^(1[0-2]|[1-9])([AB])$/i.exec(key.trim());
  if (!match) return null;
  return {
    num: Number(match[1]),
    letter: match[2]!.toUpperCase() as "A" | "B",
  };
}

/**
 * Harmonic compatibility:
 * Same key, relative major/minor (e.g. 8A <-> 8B), or +/- 1 step on the 1-12 Camelot wheel.
 */
export function isCamelotCompatible(keyA: string, keyB: string): boolean {
  const a = parseCamelot(keyA);
  const b = parseCamelot(keyB);
  if (!a || !b) return true; // Permissive when key is unknown
  if (a.num === b.num) return true;
  if (a.letter !== b.letter) return false;
  const diff = Math.abs(a.num - b.num);
  return diff === 1 || diff === 11;
}

/**
 * BPM compatibility:
 * Within +/- 12%, or half-time / double-time within +/- 12%.
 */
export function isBpmCompatible(bpmA: number, bpmB: number): boolean {
  if (bpmA <= 0 || bpmB <= 0) return true;
  const ratios = [bpmB / bpmA, (bpmB * 2) / bpmA, bpmB / (bpmA * 2)];
  return ratios.some((r) => Math.abs(r - 1) <= 0.12);
}

export function sampleEnergyFromCurve(
  curve: readonly number[],
  index: number,
  total: number
): number {
  if (curve.length === 0) return 7;
  if (curve.length === 1) return curve[0]!;
  const ratio = total <= 1 ? 0 : index / (total - 1);
  const pos = ratio * (curve.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.min(curve.length - 1, lo + 1);
  const frac = pos - lo;
  return Math.round(curve[lo]! * (1 - frac) + curve[hi]! * frac);
}

export function extractCommandDirectives(prompt: string): {
  excludeArtists: string[];
  dedication: { to: string; message?: string } | null;
  preferRetro: boolean;
  preferAuntySafe: boolean;
  slowDownCount: number;
  moreEnergy: boolean;
  lessPunjabi: boolean;
} {
  const lower = prompt.toLowerCase();
  const excludeArtists: string[] = [];

  const noMoreMatch = /\bno\s+more\s+([a-z0-9\s.&'-]{2,40})/i.exec(prompt);
  if (noMoreMatch?.[1]) {
    excludeArtists.push(noMoreMatch[1].trim());
  }

  let dedication: { to: string; message?: string } | null = null;
  const dedMatch =
    /dedicate(?:\s+the\s+next\s+song)?\s+to\s+([a-z0-9\s.'-]{2,40})/i.exec(
      prompt
    );
  if (dedMatch?.[1]) {
    dedication = {
      to: dedMatch[1].trim(),
      message: "Requested live on CueClub",
    };
  }

  const slowMatch = /slow\s+it\s+down(?:\s+for\s+(\d+)\s+songs?)?/i.exec(lower);
  const slowDownCount = slowMatch ? Number(slowMatch[1] ?? 3) : 0;

  return {
    excludeArtists,
    dedication,
    preferRetro: /retro|90s|classic|old/i.test(lower),
    preferAuntySafe: /aunt|family|uncle|sangeet|wedding|clean/i.test(lower),
    slowDownCount,
    moreEnergy: /more\s+energy|peak|pump|hype|banger/i.test(lower),
    lessPunjabi: /less\s+punjabi|more\s+hindi|more\s+bollywood/i.test(lower),
  };
}

export interface BuildRuleCompliantPlanOptions {
  readonly catalog: readonly CatalogTrack[];
  readonly candidateOrderIds?: readonly string[];
  readonly targetCount: number;
  readonly energyCurve: readonly number[];
  readonly excludeArtists?: readonly string[];
  readonly recentTrackIds?: readonly string[];
  readonly prompt: string;
  readonly peakNow?: boolean;
  readonly moodId?: string;
  readonly energyBand?: "chill" | "build" | "peak" | "bangers";
}

/**
 * Builds or repairs a track sequence strictly from existing catalog IDs,
 * obeying: <=2 consecutive same artist, BPM +/-12%, Camelot +/-1, language blocks 3-5,
 * and energy curve tracking.
 */
export function buildRuleCompliantPlan(
  opts: BuildRuleCompliantPlanOptions
): PlannedTrack[] {
  const directives = extractCommandDirectives(opts.prompt);
  const excludedSet = new Set(
    [...(opts.excludeArtists ?? []), ...directives.excludeArtists].map((a) =>
      a.toLowerCase()
    )
  );

  let pool = opts.catalog.filter(
    (t) =>
      t.embeddable &&
      !excludedSet.has(t.artist.toLowerCase()) &&
      !Array.from(excludedSet).some((ex) => t.artist.toLowerCase().includes(ex))
  );
  if (pool.length === 0) {
    pool = [...opts.catalog];
  }

  const catalogById = new Map(pool.map((t) => [t.id, t]));
  const seededCandidates: CatalogTrack[] = [];
  if (opts.candidateOrderIds) {
    for (const id of opts.candidateOrderIds) {
      const found = catalogById.get(id);
      if (found) seededCandidates.push(found);
    }
  }

  const seededIndexById = new Map(seededCandidates.map((t, idx) => [t.id, idx]));
  const recentSet = new Set(opts.recentTrackIds ?? []);
  const result: PlannedTrack[] = [];
  let prevTrack: CatalogTrack | null = null;
  let sameArtistRun = 0;
  let sameLangRun = 0;
  let currentLang = "";

  for (let i = 0; i < opts.targetCount; i++) {
    let targetEnergy = sampleEnergyFromCurve(
      opts.energyCurve,
      i,
      opts.targetCount
    );
    if (opts.peakNow && i < 3) {
      targetEnergy = Math.min(10, 8 + i);
    } else if (directives.slowDownCount > 0 && i < directives.slowDownCount) {
      targetEnergy = Math.max(3, targetEnergy - 3);
    } else if (directives.moreEnergy) {
      targetEnergy = Math.min(10, targetEnergy + 2);
    }

    const candidates =
      seededCandidates[i] && i < seededCandidates.length
        ? [seededCandidates[i]!, ...pool]
        : pool;

    let bestTrack: CatalogTrack = pool[0]!;
    let bestScore = -Infinity;
    let bestRules: string[] = [];

    for (const cand of candidates) {
      const artistSame =
        prevTrack !== null &&
        cand.artist.toLowerCase() === prevTrack.artist.toLowerCase();
      // Hard rule: never > 2 consecutive songs by the same artist (when alternatives exist)
      if (artistSame && sameArtistRun >= 2 && pool.length > 1) {
        continue;
      }

      let score = 0;
      const rules: string[] = [];

      const energyDiff = Math.abs(cand.energy - targetEnergy);
      score += 10 - energyDiff * 2;
      if (energyDiff <= 1) rules.push("Energy Match");

      if (prevTrack) {
        if (isBpmCompatible(prevTrack.bpm, cand.bpm)) {
          score += 6;
          rules.push("BPM ±12%");
        } else {
          // Discourage jarring tempo drops/spikes when smoother BPM step options exist
          score -= 8;
        }
        if (isCamelotCompatible(prevTrack.camelotKey, cand.camelotKey)) {
          score += 5;
          rules.push("Camelot ±1");
        }
        if (artistSame && pool.length > 4) {
          score -= 14;
        }
        if (cand.id === prevTrack.id && pool.length > 1) {
          score -= 25;
        }
      }

      // Language block rule: prefer keeping blocks of 3-5 before switching
      if (currentLang) {
        if (cand.lang === currentLang && sameLangRun < 4) {
          score += 3;
          rules.push("Lang Block");
        } else if (cand.lang !== currentLang && sameLangRun >= 3) {
          score += 3;
          rules.push("Lang Switch");
        }
      }

      if (directives.preferAuntySafe && cand.tags.includes("aunty-safe")) {
        score += 6;
        rules.push("Aunty-Safe");
      }
      if (
        directives.preferRetro &&
        (cand.moods.includes("retro") || cand.year <= 2005)
      ) {
        score += 6;
        rules.push("Retro");
      }
      if (directives.lessPunjabi && cand.lang !== "punjabi") {
        score += 5;
      }
      if (recentSet.has(cand.id) && i < pool.length) {
        score -= 6;
      }

      // Slight variety bonus when not recently picked in this plan
      const alreadyInPlan = result.filter((r) => r.id === cand.id).length;
      score -= alreadyInPlan * (pool.length >= 30 ? 80 : 8);

      // Tight BPM bonus when within +/-6% (pro club lock)
      if (prevTrack && Math.abs(cand.bpm - prevTrack.bpm) / prevTrack.bpm <= 0.06) {
        score += 4;
        if (!rules.includes("BPM ±6%")) rules.push("BPM ±6%");
      }

      // YouTube Music popularity & positive crowd-review quality bonus
      score += ((cand.qualityScore ?? 65) - 60) * 0.18;

      // Preserve curated per-mood flagship headliners & candidate order priority
      const moodRankIdx = getMoodPlaylistRank(cand.id, opts.moodId);
      if (moodRankIdx >= 0 && moodRankIdx < 30) {
        score += 18 - Math.floor(moodRankIdx / 2);
      }
      const orderIdx = seededIndexById.get(cand.id);
      if (orderIdx !== undefined && orderIdx < 24) {
        score += 10 - Math.floor(orderIdx / 3);
      }

      if (score > bestScore) {
        bestScore = score;
        bestTrack = cand;
        bestRules = rules;
      }
    }

    if (
      prevTrack &&
      bestTrack.artist.toLowerCase() === prevTrack.artist.toLowerCase()
    ) {
      sameArtistRun += 1;
    } else {
      sameArtistRun = 1;
    }

    if (bestTrack.lang === currentLang) {
      sameLangRun += 1;
    } else {
      currentLang = bestTrack.lang;
      sameLangRun = 1;
    }

    const autoPolicy = resolveAutoCutPolicy({
      moodId: opts.moodId,
      energyBand: opts.energyBand,
      trackEnergy: bestTrack.energy,
    });

    const activeMoodLabel = (opts.moodId ?? bestTrack.moods[0] ?? "party").toUpperCase();
    const reasonParts: string[] = [];
    if (opts.peakNow && i < 3) {
      reasonParts.push(`Peak ramp ${i + 1}/3 (${bestTrack.energy}/10 energy)`);
    } else if (directives.preferAuntySafe && bestTrack.tags.includes("aunty-safe")) {
      reasonParts.push("Family & aunty-safe crowd pleaser");
    } else if (bestTrack.moodReview) {
      const contextualReview = opts.moodId
        ? bestTrack.moodReview.replace(
            /AI-verified for [A-Z0-9-]+/i,
            `Pro pick for ${activeMoodLabel}`
          )
        : bestTrack.moodReview;
      reasonParts.push(contextualReview);
    } else if (prevTrack && isCamelotCompatible(prevTrack.camelotKey, bestTrack.camelotKey)) {
      reasonParts.push(
        `${prevTrack.camelotKey}→${bestTrack.camelotKey} Harmonic · ${bestTrack.bpm} BPM`
      );
    } else {
      reasonParts.push(
        `Energy ${bestTrack.energy}/10 · ${bestTrack.lang} ${bestTrack.moods[0] ?? "party"}`
      );
    }

    const transitionStyle = autoPolicy.transitionType;

    result.push({
      id: bestTrack.id,
      hookStart: bestTrack.hook.startSec,
      hookEnd: bestTrack.hook.endSec,
      transition: transitionStyle,
      overlapSec: autoPolicy.overlapSec,
      reason: reasonParts.join(" · "),
      rulesApplied: bestRules.slice(0, 3),
    });

    prevTrack = bestTrack;
  }

  return result;
}
