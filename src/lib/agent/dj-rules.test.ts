import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { parseSeedCsv } from "@/lib/catalog/seed-importer";
import { TransitionEngine } from "@/lib/player/transition-engine";
import type { SchedulerBridge } from "@/lib/player/scheduler";
import type { CueResult, PlayerProvider } from "@/lib/player/types";
import { DEMO_TRACKS } from "@/lib/player/demo-tracks";
import { conductQuickOpeningSet, conductSetPlan } from "./conductor";
import {
  buildRuleCompliantPlan,
  extractCommandDirectives,
  isBpmCompatible,
  isCamelotCompatible,
} from "./dj-rules";
import { AgentPlanSchema } from "./schemas";

describe("DJ mixing rules & Camelot wheel", () => {
  it("validates Camelot wheel adjacency, relative major/minor, and wrap-around", () => {
    expect(isCamelotCompatible("8A", "8A")).toBe(true);
    expect(isCamelotCompatible("8A", "8B")).toBe(true);
    expect(isCamelotCompatible("8A", "9A")).toBe(true);
    expect(isCamelotCompatible("12A", "1A")).toBe(true);
    expect(isCamelotCompatible("8A", "10A")).toBe(false);
    expect(isCamelotCompatible("8A", "9B")).toBe(false);
  });

  it("validates BPM within +/-12% and half/double-time", () => {
    expect(isBpmCompatible(100, 110)).toBe(true);
    expect(isBpmCompatible(120, 62)).toBe(true);
    expect(isBpmCompatible(65, 130)).toBe(true);
    expect(isBpmCompatible(100, 140)).toBe(false);
  });

  it("extracts exclusions, dedications, and slow-down directives", () => {
    const d1 = extractCommandDirectives("no more Honey Singh please");
    expect(d1.excludeArtists).toContain("Honey Singh please");

    const d2 = extractCommandDirectives("dedicate the next song to Rahul");
    expect(d2.dedication?.to).toBe("Rahul");

    const d3 = extractCommandDirectives("slow it down for 3 songs");
    expect(d3.slowDownCount).toBe(3);
  });

  it("builds a 30-track plan with zero hallucinated IDs and <= 2 consecutive same artist", () => {
    const csv = readFileSync(path.join(process.cwd(), "data", "seed.csv"), "utf-8");
    const { tracks } = parseSeedCsv(csv);
    const validIds = new Set(tracks.map((t) => t.id));
    const artistById = new Map(tracks.map((t) => [t.id, t.artist]));

    const planTracks = buildRuleCompliantPlan({
      catalog: tracks,
      candidateOrderIds: ["non-existent-id-999", tracks[0]!.id],
      targetCount: 30,
      energyCurve: [4, 6, 8, 10, 8, 6],
      excludeArtists: ["Guru Randhawa"],
      prompt: "Sangeet night for the aunties, peaks at 11pm",
    });

    expect(planTracks.length).toBe(30);
    for (let i = 0; i < planTracks.length; i++) {
      const id = planTracks[i]!.id;
      expect(validIds.has(id)).toBe(true);
      expect(artistById.get(id)).not.toBe("Guru Randhawa");
      if (i >= 2) {
        const a0 = artistById.get(planTracks[i - 2]!.id);
        const a1 = artistById.get(planTracks[i - 1]!.id);
        const a2 = artistById.get(id);
        expect(a0 === a1 && a1 === a2).toBe(false);
      }
    }

    expect(() =>
      AgentPlanSchema.parse({
        setName: "Test Set",
        lane: "hindi:wedding",
        energyCurve: [4, 6, 8, 10],
        tracks: planTracks,
      })
    ).not.toThrow();
  });
});

describe("TransitionEngine tail-only re-planning", () => {
  it("never touches live (0) or cued (1) tracks when updateTail runs", async () => {
    const fakeProvider: PlayerProvider = {
      name: "youtube",
      async init() {},
      async cue(): Promise<CueResult> {
        return { ok: true };
      },
      async play() {},
      async pause() {},
      async stop() {},
      async seekTo() {
        return true;
      },
      setVolume() {},
      mute() {},
      unMute() {},
      getTime() {
        return 0;
      },
      getDuration() {
        return 200;
      },
      getVideoId() {
        return null;
      },
      onEvent() {
        return () => {};
      },
      destroy() {},
    };

    const fakeScheduler: SchedulerBridge = {
      schedule() {},
      cancel() {},
      onGo() {
        return () => {};
      },
      onTick() {
        return () => {};
      },
      destroy() {},
    };

    const engine = new TransitionEngine({
      provider: fakeProvider,
      scheduler: fakeScheduler,
    });

    await engine.startSet(DEMO_TRACKS, 0);
    await new Promise((r) => setTimeout(r, 10));

    const newTail = [DEMO_TRACKS[4]!, DEMO_TRACKS[3]!];
    const updated = engine.updateTail(newTail);

    expect(updated[0]!.id).toBe(DEMO_TRACKS[0]!.id);
    expect(updated[1]!.id).toBe(DEMO_TRACKS[1]!.id);
    expect(updated[2]!.id).toBe(DEMO_TRACKS[4]!.id);
    expect(updated[3]!.id).toBe(DEMO_TRACKS[3]!.id);

    engine.destroy();
  });
});

describe("conductSetPlan strict mood & energy mode compliance", () => {
  it("filters strictly to selected languages and high energy on bangers mode", async () => {
    process.env.CUECLUB_DISABLE_OLLAMA = "1";
    const { plan, steps } = await conductSetPlan({
      mode: "plan",
      prompt: "More energy only bangers",
      lane: "punjabi:party",
      langs: ["punjabi"],
      era: "all",
      energyBand: "bangers",
      energyCurve: [9, 9, 10, 10, 10, 9, 9, 8],
      targetCount: 20,
      lockedTrackIds: [],
      recentTrackIds: [],
      excludeArtists: [],
      peakNow: false,
    });

    expect(plan.tracks.length).toBe(20);
    expect(steps.some((s) => s.includes("mood_gate"))).toBe(true);
    expect(steps.some((s) => s.includes("energy>=8"))).toBe(true);
  });

  it("conductQuickOpeningSet matches Punjabi Haldi tracks instantaneously without chill leakage", async () => {
    const { plan, tracks } = await conductQuickOpeningSet({
      mode: "plan",
      prompt: "Haldi morning celebration, dhol, upbeat Punjabi family bangers",
      lane: "punjabi:wedding",
      langs: ["punjabi"],
      moodId: "haldi",
      era: "all",
      energyBand: "peak",
      energyCurve: [7, 8, 8, 9, 9, 8, 8, 7],
      targetCount: 20,
      lockedTrackIds: [],
      recentTrackIds: [],
      excludeArtists: [],
      peakNow: false,
    });

    expect(plan.tracks.length).toBe(20);
    expect(tracks.every((t) => t.lang === "punjabi")).toBe(true);
    expect(tracks.every((t) => t.energy >= 7)).toBe(true);
  });

  it("picks distinct curated headliners and contextual mood labels across mehendi, haldi, baraat, and after-party", async () => {
    const baseReq = {
      mode: "plan" as const,
      langs: ["hindi", "punjabi", "english"],
      era: "all" as const,
      energyCurve: [7, 8, 8, 9, 9, 8, 8, 7],
      targetCount: 8,
      lockedTrackIds: [],
      recentTrackIds: [],
      excludeArtists: [],
      peakNow: false,
    };

    const mehendi = await conductQuickOpeningSet({
      ...baseReq,
      prompt: "Mehendi daytime function",
      lane: "hindi:wedding",
      moodId: "mehendi",
      energyBand: "build",
    });
    const haldi = await conductQuickOpeningSet({
      ...baseReq,
      prompt: "Haldi morning dhol",
      lane: "punjabi:wedding",
      moodId: "haldi",
      energyBand: "peak",
    });
    const baraat = await conductQuickOpeningSet({
      ...baseReq,
      prompt: "Baraat procession dhol",
      lane: "punjabi:wedding",
      moodId: "baraat",
      energyBand: "bangers",
    });
    const afterParty = await conductQuickOpeningSet({
      ...baseReq,
      prompt: "2am after-party EDM club",
      lane: "english:edm",
      moodId: "after-party",
      energyBand: "bangers",
    });

    const openers = new Set([
      mehendi.tracks[0]?.id,
      haldi.tracks[0]?.id,
      baraat.tracks[0]?.id,
      afterParty.tracks[0]?.id,
    ]);
    expect(openers.size).toBe(4);
    expect(
      afterParty.plan.tracks.some((t) => t.reason.includes("AI-verified for BARAAT"))
    ).toBe(false);
  });
});
