import { z } from "zod";
import type { HookRecord } from "@/lib/hooks/hook-priority";
import type { HookWindow } from "@/lib/player/types";
import { resolveWinningHook } from "@/lib/hooks/hook-priority";

export const CatalogTrackSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  artist: z.string().min(1),
  year: z.number().int(),
  lang: z.string().min(1),
  moods: z.array(z.string()),
  tags: z.array(z.string()),
  bpm: z.number().positive(),
  camelotKey: z.string().min(2),
  energy: z.number().int().min(1).max(10),
  ytId: z.string().min(1),
  altYtIds: z.array(z.string()),
  embeddable: z.boolean(),
  versionLabel: z.enum(["OG", "New"]).nullable(),
  durationSec: z.number().positive(),
  hook: z.custom<HookWindow>(),
  viewCount: z.number().nonnegative().optional(),
  likeCount: z.number().nonnegative().optional(),
  commentCount: z.number().nonnegative().optional(),
  qualityScore: z.number().min(0).max(100).optional(),
  moodReview: z.string().max(240).optional(),
});

export type CatalogTrack = z.infer<typeof CatalogTrackSchema>;

export const SeedCsvRowSchema = z.object({
  title: z.string().min(1),
  artist: z.string().min(1),
  year: z.coerce.number().int().min(1950).max(2100),
  lang: z.string().min(1),
  moods: z.string(),
  version_label: z.string().optional().default(""),
  yt_id: z.string().optional().default(""),
  hook_start: z.string().optional().default(""),
  hook_end: z.string().optional().default(""),
  status: z.enum(["verified", "unverified"]).optional().default("unverified"),
});

interface TrackEnrichment {
  readonly bpm: number;
  readonly camelotKey: string;
  readonly energy: number;
  readonly ytId: string;
  readonly altYtIds: readonly string[];
  readonly durationSec: number;
  readonly tags: readonly string[];
}

const KNOWN_TRACK_METADATA: Record<string, TrackEnrichment> = {
  "high-rated-gabru": {
    bpm: 108,
    camelotKey: "8A",
    energy: 8,
    ytId: "hjWf8A0YNSE",
    altYtIds: ["DxCfhmYe-Cw"],
    durationSec: 217,
    tags: ["diwali", "sangeet", "hostel", "aunty-safe"],
  },
  laembadgini: {
    bpm: 102,
    camelotKey: "8B",
    energy: 7,
    ytId: "15Sjjl_24x0",
    altYtIds: ["_oMWP-ukR2U"],
    durationSec: 339,
    tags: ["diwali", "sangeet", "aunty-safe"],
  },
  "brown-munde": {
    bpm: 95,
    camelotKey: "9A",
    energy: 8,
    ytId: "VNs_cCtdbPc",
    altYtIds: ["ab-F3lRDqsc"],
    durationSec: 268,
    tags: ["gym", "hostel", "late-night"],
  },
  excuses: {
    bpm: 98,
    camelotKey: "7A",
    energy: 6,
    ytId: "vX2cDW8LUWk",
    altYtIds: ["EIN3TFCjVko"],
    durationSec: 177,
    tags: ["road-trip", "chill", "hostel"],
  },
  lover: {
    bpm: 104,
    camelotKey: "9A",
    energy: 7,
    ytId: "mH_LFkWxpI0",
    altYtIds: ["9j4WRlFwrcA"],
    durationSec: 188,
    tags: ["diwali", "road-trip", "aunty-safe"],
  },
  "mundian-to-bach-ke": {
    bpm: 100,
    camelotKey: "8A",
    energy: 9,
    ytId: "x9WO2ieJMYk",
    altYtIds: ["DJztXj2GPfk"],
    durationSec: 237,
    tags: ["diwali", "wedding", "retro", "aunty-safe"],
  },
  "tunak-tunak-tun": {
    bpm: 130,
    camelotKey: "11A",
    energy: 10,
    ytId: "92ydUdqWE1g",
    altYtIds: ["QoEONbxXWIQ"],
    durationSec: 257,
    tags: ["diwali", "sangeet", "retro", "aunty-safe", "hostel"],
  },
  "chaiyya-chaiyya": {
    bpm: 128,
    camelotKey: "10A",
    energy: 9,
    ytId: "K-pX4qwtAxA",
    altYtIds: ["4Ltmp-dER7k"],
    durationSec: 407,
    tags: ["diwali", "sangeet", "retro", "aunty-safe", "road-trip"],
  },
  "pappu-cant-dance": {
    bpm: 124,
    camelotKey: "10B",
    energy: 8,
    ytId: "dbdtBQ16CXc",
    altYtIds: ["-FhFqut3OJE"],
    durationSec: 258,
    tags: ["sangeet", "hostel", "aunty-safe"],
  },
  ghoomar: {
    bpm: 118,
    camelotKey: "9B",
    energy: 8,
    ytId: "CU1tFtk_NFY",
    altYtIds: ["6cKErCWrb44"],
    durationSec: 276,
    tags: ["diwali", "wedding", "sangeet", "garba", "aunty-safe"],
  },
  suit: {
    bpm: 106,
    camelotKey: "8A",
    energy: 7,
    ytId: "uQ763VvqiEM",
    altYtIds: ["kk1nS-hlze4"],
    durationSec: 203,
    tags: ["diwali", "wedding", "aunty-safe"],
  },
  "char-baj-gaye": {
    bpm: 126,
    camelotKey: "11B",
    energy: 9,
    ytId: "7pmZkXWpYqg",
    altYtIds: ["cj1jnyy3Egw"],
    durationSec: 219,
    tags: ["hostel", "late-night", "club"],
  },
};

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export interface ParsedSeedCatalog {
  readonly tracks: CatalogTrack[];
  readonly hooks: HookRecord[];
}

export function parseSeedCsv(csvText: string): ParsedSeedCatalog {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return { tracks: [], hooks: [] };
  }

  const headers = lines[0]!.split(",").map((h) => h.trim());
  const tracks: CatalogTrack[] = [];
  const hooks: HookRecord[] = [];
  const nowIso = new Date().toISOString();

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i]!.split(",").map((c) => c.trim());
    const rawObj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rawObj[h] = cols[idx] ?? "";
    });

    const parsed = SeedCsvRowSchema.parse(rawObj);
    const slug = slugifyTitle(parsed.title);
    const enrichment = KNOWN_TRACK_METADATA[slug] ?? {
      bpm: 110,
      camelotKey: "8A",
      energy: 7,
      ytId: parsed.yt_id || `pending-${slug}`,
      altYtIds: [],
      durationSec: 210,
      tags: [],
    };

    const trackId = `track-${slug}`;
    const versionLabel =
      parsed.version_label === "OG" || parsed.version_label === "New"
        ? parsed.version_label
        : null;
    const moods = parsed.moods
      .split("|")
      .map((m) => m.trim().toLowerCase())
      .filter(Boolean);

    const trackHooks: HookRecord[] = [];
    const startNum = Number(parsed.hook_start);
    const endNum = Number(parsed.hook_end);
    if (
      parsed.hook_start.length > 0 &&
      parsed.hook_end.length > 0 &&
      Number.isFinite(startNum) &&
      Number.isFinite(endNum) &&
      endNum > startNum
    ) {
      const curatedRecord: HookRecord = {
        id: `hook-curated-${slug}`,
        trackId,
        startSec: startNum,
        endSec: endNum,
        source: "curated",
        confidence: parsed.status === "verified" ? 0.9 : 0.6,
        status: parsed.status,
        version: 1,
        createdAt: nowIso,
      };
      trackHooks.push(curatedRecord);
      hooks.push(curatedRecord);
    }

    const winningHook = resolveWinningHook(trackHooks, enrichment.durationSec);

    tracks.push({
      id: trackId,
      slug,
      title: parsed.title,
      artist: parsed.artist,
      year: parsed.year,
      lang: parsed.lang.toLowerCase(),
      moods,
      tags: [...enrichment.tags],
      bpm: enrichment.bpm,
      camelotKey: enrichment.camelotKey,
      energy: enrichment.energy,
      ytId: parsed.yt_id || enrichment.ytId,
      altYtIds: [...enrichment.altYtIds],
      embeddable: true,
      versionLabel,
      durationSec: enrichment.durationSec,
      hook: winningHook,
      qualityScore: 94,
      moodReview: "Curated CueClub flagship anthem · High crowd replay confidence",
    });
  }

  return { tracks, hooks };
}
