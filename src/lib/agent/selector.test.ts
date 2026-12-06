import { describe, expect, it } from "vitest";
import type { CatalogTrack } from "@/lib/catalog/seed-importer";
import { conductQuickOpeningSet } from "./conductor";
import {
  balanceMultiLangTopPool,
  isTrackSadOrMismatchedForMood,
  scoreTrackForMoodAndQuality,
} from "./selector";

function makeCatalogTrack(overrides: Partial<CatalogTrack>): CatalogTrack {
  return {
    id: overrides.id ?? "track-default",
    slug: overrides.slug ?? "default",
    title: overrides.title ?? "Default Track",
    artist: overrides.artist ?? "Default Artist",
    year: overrides.year ?? 2022,
    lang: overrides.lang ?? "hindi",
    moods: overrides.moods ?? ["party"],
    tags: overrides.tags ?? ["diwali"],
    bpm: overrides.bpm ?? 120,
    camelotKey: overrides.camelotKey ?? "8A",
    energy: overrides.energy ?? 8,
    ytId: overrides.ytId ?? "dQw4w9WgXcQ",
    altYtIds: overrides.altYtIds ?? [],
    embeddable: true,
    versionLabel: null,
    durationSec: 210,
    hook: {
      startSec: 40,
      endSec: 80,
      source: "fallback",
      confidence: 0.25,
      status: "unverified",
      version: 1,
    },
    viewCount: overrides.viewCount,
    qualityScore: overrides.qualityScore,
    moodReview: overrides.moodReview,
  };
}

describe("AI DJ Music Selector (YouTube Music quality & mood gating)", () => {
  it("flags sad heartbreak tracks as mismatched on festive Baraat/Sangeet moods", () => {
    const sadSong = makeCatalogTrack({
      title: "Mann Bharrya",
      moods: ["sad", "chill"],
      tags: ["sad"],
      energy: 4,
    });
    expect(isTrackSadOrMismatchedForMood(sadSong, "baraat")).toBe(true);
    expect(isTrackSadOrMismatchedForMood(sadSong, "chill-dinner")).toBe(false);
  });

  it("ranks mega-hit mood matches above generic obscure uploads", () => {
    const anthem = makeCatalogTrack({
      id: "track-london-thumakda",
      title: "London Thumakda",
      artist: "Neha Kakkar",
      moods: ["wedding", "dance"],
      tags: ["baraat", "sangeet", "aunty-safe"],
      energy: 9,
      viewCount: 450_000_000,
      qualityScore: 95,
    });
    const obscure = makeCatalogTrack({
      id: "track-obscure",
      title: "Random Night Track",
      artist: "T-Series",
      moods: ["party"],
      tags: ["club"],
      energy: 6,
      viewCount: 80_000,
      qualityScore: 35,
    });

    const sAnthem = scoreTrackForMoodAndQuality(anthem, {
      prompt: "Baraat dhol wedding bangers",
      moodId: "baraat",
      energyBand: "bangers",
    });
    const sObscure = scoreTrackForMoodAndQuality(obscure, {
      prompt: "Baraat dhol wedding bangers",
      moodId: "baraat",
      energyBand: "bangers",
    });

    expect(sAnthem).toBeGreaterThan(sObscure + 35);
  });

  it("fairly interleaves multi-language picks instead of letting 1 language dominate", () => {
    const tracks = [
      ...Array.from({ length: 12 }, (_, i) =>
        makeCatalogTrack({ id: `h-${i}`, lang: "hindi" })
      ),
      ...Array.from({ length: 6 }, (_, i) =>
        makeCatalogTrack({ id: `m-${i}`, lang: "marathi" })
      ),
    ];

    const balanced = balanceMultiLangTopPool(tracks, ["hindi", "marathi"], 12);
    const marathiCount = balanced.filter((t) => t.lang === "marathi").length;
    expect(marathiCount).toBeGreaterThanOrEqual(4);
  });

  it("opens Baraat with authentic high-energy wedding dance hits (excluding Chill/Sad songs)", async () => {
    const res = await conductQuickOpeningSet({
      mode: "plan",
      prompt: "Baraat procession nonstop dhol bangers",
      lane: "punjabi:wedding",
      moodId: "baraat",
      langs: ["hindi", "punjabi"],
      era: "all",
      energyBand: "bangers",
      energyCurve: [9, 9, 10, 10, 10, 9, 9, 8],
      targetCount: 12,
      lockedTrackIds: [],
      recentTrackIds: [],
      excludeArtists: [],
      peakNow: false,
    });

    const titles = res.tracks.map((t) => t.title.toLowerCase());
    expect(titles.some((t) => t.includes("pasoori"))).toBe(false);
    expect(titles.some((t) => t.includes("mann bharrya"))).toBe(false);
    expect(res.tracks.every((t) => t.energy >= 7)).toBe(true);
  });
});
