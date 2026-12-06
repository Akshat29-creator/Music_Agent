import { readFileSync } from "fs";
import path from "path";
import type { CatalogTrack } from "@/lib/catalog/seed-importer";

let cachedMoodPlaylists: Record<string, string[]> | null = null;
function getMoodPlaylistsIndex(): Record<string, string[]> {
  if (cachedMoodPlaylists) return cachedMoodPlaylists;
  try {
    const raw = readFileSync(
      path.join(process.cwd(), "data", "mood-playlists.json"),
      "utf-8"
    );
    cachedMoodPlaylists = JSON.parse(raw) as Record<string, string[]>;
  } catch {
    cachedMoodPlaylists = {};
  }
  return cachedMoodPlaylists;
}

export function getMoodPlaylistRank(
  trackId: string,
  moodId?: string
): number {
  const moodKey = moodId?.toLowerCase();
  if (!moodKey) return -1;
  const list = getMoodPlaylistsIndex()[moodKey];
  return list ? list.indexOf(trackId) : -1;
}

interface MoodProfile {
  readonly boostKeywords: readonly string[];
  readonly rejectKeywords: readonly string[];
  readonly minEnergy?: number;
  readonly maxEnergy?: number;
}

const SAD_OR_SLOW_KEYWORDS = [
  "sad",
  "bewafa",
  "bewaffa",
  "qismat",
  "mann bharrya",
  "heartbreak",
  "judai",
  "dard",
  "broken",
  "tadap",
  "alvida",
  "khairiyat",
  "channa mereya",
  "thukra ke",
];

export const MOOD_PROFILES: Record<string, MoodProfile> = {
  baraat: {
    boostKeywords: [
      "dhol",
      "baraat",
      "bhangra",
      "ghodi",
      "london thumakda",
      "kala chashma",
      "tunak",
      "nagada",
      "gallan",
      "morni",
      "nachde",
      "high rated",
      "proper patola",
      "tauba",
      "makhna",
      "zingaat",
      "sauda khara",
    ],
    rejectKeywords: SAD_OR_SLOW_KEYWORDS,
    minEnergy: 8,
  },
  haldi: {
    boostKeywords: [
      "haldi",
      "dhol",
      "nachde",
      "london",
      "genda",
      "banno",
      "morni",
      "gal mitthi",
      "laembadgini",
      "suit",
      "lover",
      "sangeet",
      "aunty-safe",
    ],
    rejectKeywords: [...SAD_OR_SLOW_KEYWORDS, "sicko", "fe!n", "295"],
    minEnergy: 7,
  },
  mehendi: {
    boostKeywords: [
      "mehendi",
      "mehndi",
      "folk",
      "london",
      "gal mitthi",
      "sasural",
      "ghoomar",
      "lover",
      "pasoori",
      "aunty-safe",
    ],
    rejectKeywords: [...SAD_OR_SLOW_KEYWORDS, "edm", "sicko", "fe!n"],
    minEnergy: 5,
    maxEnergy: 9,
  },
  sangeet: {
    boostKeywords: [
      "sangeet",
      "dance",
      "badtameez",
      "kar gayi",
      "gallan",
      "nachde",
      "kala chashma",
      "london thumakda",
      "nagada",
      "ghoomar",
      "bom diggy",
      "chunnari",
      "aunty-safe",
    ],
    rejectKeywords: SAD_OR_SLOW_KEYWORDS,
    minEnergy: 7,
  },
  cocktail: {
    boostKeywords: [
      "cocktail",
      "party",
      "tauba",
      "softly",
      "brown munde",
      "proper patola",
      "makhna",
      "millionaire",
      "blinding lights",
      "calm down",
      "die with a smile",
    ],
    rejectKeywords: SAD_OR_SLOW_KEYWORDS,
    minEnergy: 6,
  },
  "after-party": {
    boostKeywords: [
      "after-party",
      "club",
      "edm",
      "hip-hop",
      "char baj gaye",
      "amplifier",
      "brown munde",
      "blinding lights",
      "waiting for love",
      "sicko",
      "fe!n",
      "not like us",
      "makhna",
    ],
    rejectKeywords: SAD_OR_SLOW_KEYWORDS,
    minEnergy: 7,
  },
  "house-party": {
    boostKeywords: [
      "party",
      "kala chashma",
      "badtameez",
      "kar gayi chull",
      "tauba",
      "makhna",
      "millionaire",
      "blinding lights",
      "animals",
    ],
    rejectKeywords: SAD_OR_SLOW_KEYWORDS,
    minEnergy: 7,
  },
  diwali: {
    boostKeywords: [
      "diwali",
      "badtameez",
      "gallan",
      "london thumakda",
      "kala chashma",
      "nagada",
      "chaiyya",
      "ghoomar",
      "proper patola",
    ],
    rejectKeywords: SAD_OR_SLOW_KEYWORDS,
    minEnergy: 7,
  },
  garba: {
    boostKeywords: [
      "garba",
      "dandiya",
      "navratri",
      "nagada",
      "ghoomar",
      "chogada",
      "dholida",
      "kamariya",
      "falguni",
    ],
    rejectKeywords: [...SAD_OR_SLOW_KEYWORDS, "edm", "hip-hop"],
    minEnergy: 8,
  },
  gym: {
    boostKeywords: [
      "gym",
      "295",
      "brown munde",
      "believer",
      "mass",
      "kuthu",
      "sidhu",
      "high rated",
      "edm",
    ],
    rejectKeywords: ["sad", "romantic", "slow", "lullaby"],
    minEnergy: 8,
  },
  "chill-dinner": {
    boostKeywords: [
      "chill",
      "sufi",
      "pasoori",
      "excuses",
      "romantic",
      "melody",
      "coke studio",
      "acoustic",
      "what was i made for",
      "die with a smile",
    ],
    rejectKeywords: ["kuthu", "edm", "bhangra"],
    maxEnergy: 6,
  },
  "road-trip": {
    boostKeywords: [
      "road-trip",
      "softly",
      "lover",
      "excuses",
      "chaiyya",
      "blinding lights",
      "calm down",
      "there's nothing holdin",
    ],
    rejectKeywords: SAD_OR_SLOW_KEYWORDS,
    minEnergy: 5,
  },
};

export function isTrackSadOrMismatchedForMood(
  track: CatalogTrack,
  moodId?: string
): boolean {
  const moodKey = moodId?.toLowerCase() ?? "";
  if (!moodKey || moodKey.includes("chill") || moodKey.includes("sad")) {
    return false;
  }
  const hay = `${track.title} ${track.artist} ${track.moods.join(" ")} ${track.tags.join(" ")}`.toLowerCase();
  if (track.moods.includes("sad") || track.tags.includes("sad")) {
    return true;
  }
  const profile = MOOD_PROFILES[moodKey];
  if (profile) {
    return profile.rejectKeywords.some((kw) => hay.includes(kw));
  }
  return SAD_OR_SLOW_KEYWORDS.some((kw) => hay.includes(kw));
}

export function scoreTrackForMoodAndQuality(
  track: CatalogTrack,
  opts: {
    prompt: string;
    moodId?: string;
    energyBand?: "chill" | "build" | "peak" | "bangers";
    era?: "all" | "latest" | "retro" | "aunty-safe";
    recentTrackIds?: readonly string[];
  }
): number {
  let score = 0;
  const moodKey = opts.moodId?.toLowerCase();
  const moodList = moodKey ? getMoodPlaylistsIndex()[moodKey] : undefined;
  const moodRankIdx = moodList ? moodList.indexOf(track.id) : -1;

  // Massive direct priority for tracks belonging cleanly to the selected mood's YouTube-curated playlist
  if (moodRankIdx >= 0) {
    score += 45 + Math.max(0, 20 - Math.floor(moodRankIdx / 3));
  } else if (moodKey && (track.moods.includes(moodKey) || track.tags.includes(moodKey))) {
    score += 28;
  } else if (moodKey && moodKey !== "all") {
    score -= 24;
  }

  const quality = track.qualityScore ?? 65;
  score = score + quality * 0.24; // Break ties by YouTube Music popularity & positive reception

  const hay = `${track.title} ${track.artist} ${track.lang} ${track.moods.join(" ")} ${track.tags.join(" ")}`.toLowerCase();
  const profile = opts.moodId ? MOOD_PROFILES[opts.moodId.toLowerCase()] : undefined;

  if (profile) {
    let keywordHits = 0;
    for (const kw of profile.boostKeywords) {
      if (hay.includes(kw)) keywordHits += 1;
    }
    score += Math.min(26, keywordHits * 9);

    if (profile.minEnergy && track.energy < profile.minEnergy) {
      score -= (profile.minEnergy - track.energy) * 8;
    }
    if (profile.maxEnergy && track.energy > profile.maxEnergy) {
      score -= (track.energy - profile.maxEnergy) * 8;
    }
  }

  // Prompt lexical alignment
  const tokens = opts.prompt
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
  if (tokens.length > 0) {
    let hits = 0;
    for (const tok of tokens) {
      if (hay.includes(tok)) hits += 1;
    }
    score += Math.min(18, (hits / tokens.length) * 24);
  }

  // Explicit band alignment
  if (opts.energyBand === "bangers") {
    score += track.energy >= 8 ? 14 : -18;
  } else if (opts.energyBand === "peak") {
    score += track.energy >= 7 ? 10 : -8;
  } else if (opts.energyBand === "chill") {
    score += track.energy <= 6 ? 14 : -16;
  }

  // Era alignment
  if (opts.era === "latest" && track.year >= 2019) score += 10;
  if (opts.era === "retro" && (track.year <= 2012 || track.moods.includes("retro"))) score += 12;
  if (opts.era === "aunty-safe" && track.tags.includes("aunty-safe")) score += 10;

  // Curated verified/YT Music view boost
  if ((track.viewCount ?? 0) >= 100_000_000) score += 8;
  else if ((track.viewCount ?? 0) >= 20_000_000) score += 4;

  // Deprioritize generic channel fallback artist names when named artists exist
  if (/^(t-series|yrf|zee music|tips official|sony music|speed records)$/i.test(track.artist)) {
    score -= 6;
  }

  // Avoid repeating recently played songs unless pool is tiny
  if (opts.recentTrackIds?.includes(track.id)) {
    score -= 22;
  }

  return score;
}

/**
 * Interleaves tracks fairly when user picked multiple languages (e.g. Hindi + Marathi + Punjabi)
 * so high-count languages never drown out smaller regional catalogs.
 */
export function balanceMultiLangTopPool(
  rankedTracks: readonly CatalogTrack[],
  langs: readonly string[],
  maxPoolSize = 90
): CatalogTrack[] {
  if (langs.length <= 1 || rankedTracks.length <= 12) {
    return rankedTracks.slice(0, maxPoolSize);
  }

  const buckets = new Map<string, CatalogTrack[]>();
  for (const l of langs) {
    buckets.set(l.toLowerCase(), []);
  }
  const other: CatalogTrack[] = [];

  for (const t of rankedTracks) {
    const key = t.lang.toLowerCase();
    const list = buckets.get(key);
    if (list) list.push(t);
    else other.push(t);
  }

  const balanced: CatalogTrack[] = [];
  const cursors = new Map<string, number>();
  let progress = true;

  // Round-robin blocks of 3 per language so DJ builds mini blocks cleanly
  while (balanced.length < maxPoolSize && progress) {
    progress = false;
    for (const l of langs) {
      const key = l.toLowerCase();
      const list = buckets.get(key) ?? [];
      const cur = cursors.get(key) ?? 0;
      const chunk = list.slice(cur, cur + 3);
      if (chunk.length > 0) {
        balanced.push(...chunk);
        cursors.set(key, cur + chunk.length);
        progress = true;
      }
      if (balanced.length >= maxPoolSize) break;
    }
  }

  if (balanced.length < maxPoolSize && other.length > 0) {
    balanced.push(...other.slice(0, maxPoolSize - balanced.length));
  }

  return balanced;
}
