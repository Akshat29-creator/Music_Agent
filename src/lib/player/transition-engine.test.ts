import { afterEach, describe, expect, it, vi } from "vitest";
import { computeBarAlignedDelayMs, type SchedulerBridge } from "./scheduler";
import { TransitionEngine } from "./transition-engine";
import {
  computeFallbackHook,
  type CueResult,
  type DeckId,
  type DemoTrack,
  type PlayerEvent,
  type PlayerProvider,
} from "./types";

class FakeScheduler implements SchedulerBridge {
  private goListeners = new Set<(jobId: string) => void>();
  private tickListeners = new Set<(jobId: string, remainingMs: number) => void>();
  public lastScheduled: { jobId: string; delayMs: number } | null = null;
  public cancelledCount = 0;

  schedule(jobId: string, delayMs: number): void {
    this.lastScheduled = { jobId, delayMs };
  }

  cancel(): void {
    this.cancelledCount += 1;
  }

  onGo(listener: (jobId: string) => void): () => void {
    this.goListeners.add(listener);
    return () => this.goListeners.delete(listener);
  }

  onTick(listener: (jobId: string, remainingMs: number) => void): () => void {
    this.tickListeners.add(listener);
    return () => this.tickListeners.delete(listener);
  }

  triggerGo(): void {
    if (!this.lastScheduled) return;
    const { jobId } = this.lastScheduled;
    for (const fn of this.goListeners) fn(jobId);
  }

  destroy(): void {
    this.goListeners.clear();
    this.tickListeners.clear();
  }
}

class FakePlayerProvider implements PlayerProvider {
  readonly name = "youtube" as const;
  private listeners = new Set<(event: PlayerEvent) => void>();
  public cueCalls: Array<{ deck: DeckId; videoId: string; startSeconds: number }> = [];
  public stoppedDecks: DeckId[] = [];
  public volumes: Record<DeckId, number> = { A: 0, B: 0 };
  public times: Record<DeckId, number> = { A: 0, B: 0 };
  public cueHandler: (
    deck: DeckId,
    videoId: string
  ) => Promise<CueResult> = async () => ({ ok: true });

  async init(): Promise<void> {}

  async cue(
    deck: DeckId,
    videoId: string,
    startSeconds: number
  ): Promise<CueResult> {
    this.cueCalls.push({ deck, videoId, startSeconds });
    return this.cueHandler(deck, videoId);
  }

  async play(): Promise<void> {}
  async pause(): Promise<void> {}

  async stop(deck: DeckId): Promise<void> {
    this.stoppedDecks.push(deck);
  }

  async seekTo(): Promise<boolean> {
    return true;
  }

  setVolume(deck: DeckId, volume01: number): void {
    this.volumes[deck] = volume01;
  }

  mute(): void {}
  unMute(): void {}

  getTime(deck: DeckId): number {
    return this.times[deck];
  }

  getDuration(): number {
    return 200;
  }

  getVideoId(): string | null {
    return null;
  }

  emit(event: PlayerEvent): void {
    for (const fn of this.listeners) fn(event);
  }

  onEvent(listener: (event: PlayerEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  destroy(): void {
    this.listeners.clear();
  }
}

function makeTracks(): DemoTrack[] {
  return [
    {
      id: "t1",
      title: "Track One",
      artist: "Artist 1",
      year: 2020,
      lang: "punjabi",
      moods: ["party"],
      bpm: 120,
      camelotKey: "8A",
      energy: 8,
      ytId: "vid-1",
      altYtIds: ["vid-1-alt"],
      durationSec: 200,
      hook: {
        startSec: 40,
        endSec: 85,
        source: "fallback",
        confidence: 0.2,
        status: "unverified",
        version: 1,
      },
      transition: "beat-cut",
      overlapSec: 6,
    },
    {
      id: "t2",
      title: "Track Two",
      artist: "Artist 2",
      year: 2021,
      lang: "punjabi",
      moods: ["party"],
      bpm: 120,
      camelotKey: "9A",
      energy: 9,
      ytId: "vid-2",
      altYtIds: ["vid-2-alt"],
      durationSec: 200,
      hook: {
        startSec: 40,
        endSec: 85,
        source: "fallback",
        confidence: 0.2,
        status: "unverified",
        version: 1,
      },
      transition: "beat-cut",
      overlapSec: 6,
    },
    {
      id: "t3",
      title: "Track Three",
      artist: "Artist 3",
      year: 2022,
      lang: "hindi",
      moods: ["dance"],
      bpm: 124,
      camelotKey: "10A",
      energy: 8,
      ytId: "vid-3",
      altYtIds: [],
      durationSec: 200,
      hook: {
        startSec: 40,
        endSec: 85,
        source: "fallback",
        confidence: 0.2,
        status: "unverified",
        version: 1,
      },
      transition: "beat-cut",
      overlapSec: 6,
    },
  ];
}

afterEach(() => {
  vi.useRealTimers();
});

describe("hook fallback and bar alignment", () => {
  it("computes fallback hook at 20% duration with 45s window and unverified status", () => {
    const hook = computeFallbackHook(200);
    expect(hook.startSec).toBe(40);
    expect(hook.endSec).toBe(85);
    expect(hook.source).toBe("fallback");
    expect(hook.status).toBe("unverified");
  });

  it("aligns beat-cut delay to next 4-beat bar boundary", () => {
    // At 120 BPM, 1 beat = 500ms, 1 bar = 2000ms
    expect(computeBarAlignedDelayMs(4500, 120)).toBe(6000);
    expect(computeBarAlignedDelayMs(4000, 120)).toBe(4000);
  });
});

describe("TransitionEngine", () => {
  it("cues next track, swaps live deck on GO, stops old deck, and cues track 3", async () => {
    const provider = new FakePlayerProvider();
    const scheduler = new FakeScheduler();
    const engine = new TransitionEngine({ provider, scheduler });
    engine.setTransitionType("beat-cut");

    await engine.startSet(makeTracks(), 0);
    await vi.waitFor(() => {
      expect(engine.getSnapshot().cueReady).toBe(true);
    });

    let snap = engine.getSnapshot();
    expect(snap.liveDeck).toBe("A");
    expect(snap.cueDeck).toBe("B");
    expect(snap.currentIndex).toBe(0);

    scheduler.triggerGo();
    await vi.waitFor(() => {
      expect(engine.getSnapshot().currentIndex).toBe(1);
    });

    snap = engine.getSnapshot();
    expect(snap.liveDeck).toBe("B");
    expect(snap.cueDeck).toBe("A");
    expect(provider.stoppedDecks).toContain("A");
    expect(provider.cueCalls.some((c) => c.videoId === "vid-3")).toBe(true);

    engine.destroy();
  });

  it("falls back to altYtIds when primary ytId is embed-blocked", async () => {
    const provider = new FakePlayerProvider();
    provider.cueHandler = async (_deck, videoId) => {
      if (videoId === "vid-1") {
        return { ok: false, reason: "embed_blocked", code: 150 };
      }
      return { ok: true };
    };
    const scheduler = new FakeScheduler();
    const engine = new TransitionEngine({ provider, scheduler });

    await engine.startSet(makeTracks(), 0);

    expect(provider.cueCalls.map((c) => c.videoId)).toContain("vid-1-alt");
    expect(engine.getSnapshot().status).toBe("playing");
    engine.destroy();
  });

  it("holds LIVE on ad_detected and skips blocked track after adGuardMaxMs", async () => {
    const provider = new FakePlayerProvider();
    provider.cueHandler = async (_deck, videoId) => {
      if (videoId === "vid-2") {
        return { ok: false, reason: "ad_detected" };
      }
      return { ok: true };
    };
    const scheduler = new FakeScheduler();
    const engine = new TransitionEngine({
      provider,
      scheduler,
      adGuardMaxMs: 40,
      adRetryIntervalMs: 10,
    });

    await engine.startSet(makeTracks(), 0);

    await vi.waitFor(() => {
      const snap = engine.getSnapshot();
      expect(snap.cueIndex).toBe(2);
      expect(snap.cueReady).toBe(true);
    });

    expect(
      engine
        .getSnapshot()
        .logs.some((l) => l.includes("Ad detected - holding current song"))
    ).toBe(true);
    engine.destroy();
  });

  it("skips live track on prolonged buffering stall", async () => {
    vi.useFakeTimers();
    const provider = new FakePlayerProvider();
    const scheduler = new FakeScheduler();
    const engine = new TransitionEngine({
      provider,
      scheduler,
      stallTimeoutMs: 500,
    });
    engine.setTransitionType("beat-cut");

    await engine.startSet(makeTracks(), 0);
    provider.emit({ type: "state", deck: "A", state: "buffering" });

    await vi.advanceTimersByTimeAsync(600);

    expect(engine.getSnapshot().currentIndex).toBe(1);
    engine.destroy();
  });

  it("re-cues Deck B and swaps upcoming queue on replaceUpcomingAndRecue while playing", async () => {
    const provider = new FakePlayerProvider();
    const scheduler = new FakeScheduler();
    const engine = new TransitionEngine({ provider, scheduler });

    const initial = makeTracks();
    await engine.startSet(initial, 0);
    await vi.waitFor(() => {
      expect(engine.getSnapshot().cueReady).toBe(true);
    });

    const newMoodTrack = {
      ...initial[2]!,
      id: "new-mood-1",
      title: "New Mood Opening Track",
      ytId: "vid-new-mood",
    };
    const updated = engine.replaceUpcomingAndRecue([newMoodTrack], {
      cutMode: "tight",
      transitionType: "drop-swap",
      overlapSec: 6,
    });

    expect(updated[0]!.id).toBe(initial[0]!.id);
    expect(updated[1]!.id).toBe("new-mood-1");
    expect(engine.getSnapshot().cutMode).toBe("tight");
    expect(engine.getSnapshot().transitionType).toBe("drop-swap");
    await vi.waitFor(() => {
      expect(provider.cueCalls.some((c) => c.videoId === "vid-new-mood")).toBe(true);
    });

    engine.destroy();
  });

  it("jumps cleanly to any mid-playlist track via playTrackAt", async () => {
    const provider = new FakePlayerProvider();
    const scheduler = new FakeScheduler();
    const engine = new TransitionEngine({ provider, scheduler });
    engine.setTransitionType("beat-cut");

    await engine.startSet(makeTracks(), 0);
    await engine.playTrackAt(2);

    expect(engine.getSnapshot().currentIndex).toBe(2);
    expect(provider.cueCalls.some((c) => c.videoId === "vid-3")).toBe(true);

    engine.destroy();
  });
});
