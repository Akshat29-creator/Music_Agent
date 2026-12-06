import {
  computeBarAlignedCutWindow,
  computeDipGains,
  computeDropSwapGains,
  computeEqualPowerGains,
  computeProBlendGains,
  type CutMode,
} from "@/lib/transition-math";
import {
  computeBarAlignedDelayMs,
  WebWorkerScheduler,
  type SchedulerBridge,
} from "./scheduler";
import type {
  DeckId,
  DemoTrack,
  PlayerEvent,
  PlayerProvider,
  TransitionType,
} from "./types";

export type EngineStatus =
  | "idle"
  | "initializing"
  | "cueing"
  | "playing"
  | "paused"
  | "blending"
  | "ad_holding"
  | "stalled"
  | "offline"
  | "error";

export interface EngineSnapshot {
  readonly status: EngineStatus;
  readonly statusMessage: string;
  readonly liveDeck: DeckId;
  readonly cueDeck: DeckId;
  readonly currentIndex: number;
  readonly cueIndex: number | null;
  readonly liveVolume: number;
  readonly cueVolume: number;
  readonly liveTimeSec: number;
  readonly cueReady: boolean;
  readonly transitionType: TransitionType;
  readonly cutMode: CutMode;
  readonly overlapSec: number;
  readonly playFullSong: boolean;
  readonly crossfader: number;
  readonly logs: readonly string[];
}

export interface TransitionEngineOptions {
  readonly provider: PlayerProvider;
  readonly scheduler?: SchedulerBridge;
  readonly adGuardMaxMs?: number;
  readonly adRetryIntervalMs?: number;
  readonly stallTimeoutMs?: number;
  readonly onSnapshot?: (snapshot: EngineSnapshot) => void;
}

export class TransitionEngine {
  private readonly provider: PlayerProvider;
  private readonly scheduler: SchedulerBridge;
  private readonly adGuardMaxMs: number;
  private readonly adRetryIntervalMs: number;
  private readonly stallTimeoutMs: number;
  private readonly onSnapshot?: (snapshot: EngineSnapshot) => void;

  private queue: DemoTrack[] = [];
  private currentIndex = 0;
  private cueIndex: number | null = null;
  private liveDeck: DeckId = "A";
  private cueDeck: DeckId = "B";
  private status: EngineStatus = "idle";
  private statusMessage = "Ready to start the aux";
  private liveVolume = 1;
  private cueVolume = 0;
  private liveTimeSec = 0;
  private cueReady = false;
  private transitionType: TransitionType = "pro-blend";
  private cutMode: CutMode = "club";
  private overlapSec = 8;
  private playFullSong = false;
  private crossfader = 0;
  private logs: string[] = [];

  private jobCounter = 0;
  private activeJobId: string | null = null;
  private rafId: number | null = null;
  private adTimer: ReturnType<typeof setTimeout> | null = null;
  private stallTimer: ReturnType<typeof setTimeout> | null = null;
  private liveSyncTimer: ReturnType<typeof setInterval> | null = null;
  private unsubProvider: (() => void) | null = null;
  private unsubGo: (() => void) | null = null;
  private destroyed = false;

  private readonly onVisibilityChange = () => {
    if (
      typeof document !== "undefined" &&
      document.visibilityState === "visible" &&
      this.status === "playing"
    ) {
      this.rescheduleFromCurrentTime();
    }
  };

  private readonly onOffline = () => {
    if (this.status === "idle") return;
    this.scheduler.cancel();
    this.setStatus("offline", "Network offline - holding current song");
  };

  private readonly onOnline = () => {
    if (this.status === "offline") {
      this.setStatus("playing", "Network restored - resuming set");
      this.rescheduleFromCurrentTime();
    }
  };

  constructor(options: TransitionEngineOptions) {
    this.provider = options.provider;
    this.scheduler = options.scheduler ?? new WebWorkerScheduler();
    this.adGuardMaxMs = options.adGuardMaxMs ?? 45_000;
    this.adRetryIntervalMs = options.adRetryIntervalMs ?? 3_000;
    this.stallTimeoutMs = options.stallTimeoutMs ?? 8_000;
    this.onSnapshot = options.onSnapshot;

    this.unsubProvider = this.provider.onEvent((ev) =>
      this.handleProviderEvent(ev)
    );
    this.unsubGo = this.scheduler.onGo((jobId) => {
      if (jobId === this.activeJobId && !this.destroyed) {
        void this.executeTransition();
      }
    });

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.onVisibilityChange);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("offline", this.onOffline);
      window.addEventListener("online", this.onOnline);
    }
  }

  getSnapshot(): EngineSnapshot {
    return {
      status: this.status,
      statusMessage: this.statusMessage,
      liveDeck: this.liveDeck,
      cueDeck: this.cueDeck,
      currentIndex: this.currentIndex,
      cueIndex: this.cueIndex,
      liveVolume: this.liveVolume,
      cueVolume: this.cueVolume,
      liveTimeSec: this.liveTimeSec,
      cueReady: this.cueReady,
      transitionType: this.transitionType,
      cutMode: this.cutMode,
      overlapSec: this.overlapSec,
      playFullSong: this.playFullSong,
      crossfader: this.crossfader,
      logs: [...this.logs],
    };
  }

  private emitSnapshot(): void {
    this.liveTimeSec = this.provider.getTime(this.liveDeck);
    this.onSnapshot?.(this.getSnapshot());
  }

  private log(entry: string): void {
    this.logs = [entry, ...this.logs].slice(0, 25);
  }

  private setStatus(status: EngineStatus, message: string): void {
    this.status = status;
    this.statusMessage = message;
    this.log(message);
    this.emitSnapshot();
  }

  async startSet(tracks: readonly DemoTrack[], startIndex = 0): Promise<void> {
    if (tracks.length === 0) return;
    this.clearAsyncTimers();
    this.queue = [...tracks];
    this.currentIndex = Math.max(0, Math.min(startIndex, tracks.length - 1));
    this.liveDeck = "A";
    this.cueDeck = "B";
    this.cueReady = false;

    const firstTrack = this.queue[this.currentIndex]!;
    this.setStatus("cueing", `Loading ${firstTrack.title} on Deck ${this.liveDeck}`);

    const firstOk = await this.cueTrackWithFallback(this.liveDeck, firstTrack);
    if (!firstOk) {
      this.setStatus("error", `Unable to play ${firstTrack.title}, skipping`);
      await this.skipNow();
      return;
    }

    this.liveVolume = 1;
    this.cueVolume = 0;
    this.provider.setVolume(this.liveDeck, 1);
    await this.provider.play(this.liveDeck);
    this.setStatus(
      "playing",
      `Playing ${firstTrack.title} · Hook ${firstTrack.hook.startSec}s–${firstTrack.hook.endSec}s`
    );

    this.scheduleCurrentTrackTransition();
    this.startLivePlayheadSync();
    void this.preCueNextTrack();
  }

  async pause(): Promise<void> {
    if (this.status !== "playing" && this.status !== "ad_holding") return;
    this.scheduler.cancel();
    await this.provider.pause(this.liveDeck);
    this.setStatus("paused", "Deck paused");
  }

  async resume(): Promise<void> {
    if (this.status !== "paused") return;
    await this.provider.play(this.liveDeck);
    this.setStatus("playing", "Resumed playback");
    this.rescheduleFromCurrentTime();
  }

  async skipNow(): Promise<void> {
    if (this.queue.length === 0) return;
    this.scheduler.cancel();
    if (this.cueReady && this.cueIndex !== null) {
      const quickDurationMs =
        this.transitionType === "beat-cut"
          ? 0
          : Math.min(3500, this.overlapSec * 1000);
      await this.executeTransition(quickDurationMs);
      return;
    }
    const nextIdx = (this.currentIndex + 1) % this.queue.length;
    await this.startSet(this.queue, nextIdx);
  }

  async previous(): Promise<void> {
    if (this.queue.length === 0) return;
    const prevIdx =
      (this.currentIndex - 1 + this.queue.length) % this.queue.length;
    await this.startSet(this.queue, prevIdx);
  }

  /**
   * Jump or smoothly blend directly to any track in the playlist (even mid-queue).
   */
  async playTrackAt(index: number): Promise<void> {
    if (this.queue.length === 0 || index < 0 || index >= this.queue.length) {
      return;
    }
    if (index === this.currentIndex && this.status === "playing") {
      return;
    }

    this.scheduler.cancel();
    if (
      this.status === "idle" ||
      this.status === "paused" ||
      this.status === "error" ||
      this.status === "blending"
    ) {
      await this.startSet(this.queue, index);
      return;
    }

    const chosenTrack = this.queue[index]!;
    this.cueIndex = index;
    this.cueReady = false;
    this.emitSnapshot();

    const ok = await this.cueTrackWithFallback(this.cueDeck, chosenTrack);
    if (!ok) {
      await this.startSet(this.queue, index);
      return;
    }

    this.cueReady = true;
    const quickBlendMs =
      this.transitionType === "beat-cut"
        ? 0
        : Math.min(4000, this.overlapSec * 1000);
    await this.executeTransition(quickBlendMs);
  }

  /**
   * Moves any track in the queue right behind LIVE and queues it on Deck B.
   */
  async cueTrackNext(index: number): Promise<DemoTrack[]> {
    if (
      this.queue.length <= 1 ||
      index < 0 ||
      index >= this.queue.length ||
      index === this.currentIndex
    ) {
      return [...this.queue];
    }

    const selected = this.queue[index]!;
    const remaining = this.queue.filter((_, idx) => idx !== index);
    const liveNewIdx = remaining.findIndex(
      (t, idx) => t.id === this.queue[this.currentIndex]?.id && idx <= this.currentIndex
    );
    const insertPos = (liveNewIdx >= 0 ? liveNewIdx : this.currentIndex) + 1;
    remaining.splice(insertPos, 0, selected);

    this.queue = remaining;
    this.currentIndex = liveNewIdx >= 0 ? liveNewIdx : this.currentIndex;
    this.cueIndex = null;
    this.cueReady = false;
    this.log(`Moved "${selected.title}" up next on Deck ${this.cueDeck}`);
    this.emitSnapshot();

    if (this.status === "playing" || this.status === "ad_holding") {
      void this.preCueNextTrack();
    }
    return [...this.queue];
  }

  async seekLiveTo(seconds: number): Promise<void> {
    const track = this.queue[this.currentIndex];
    if (!track || this.status === "idle") return;
    const clamped = Math.max(0, Math.min(seconds, track.durationSec - 4));
    await this.provider.seekTo(this.liveDeck, clamped);
    this.liveTimeSec = clamped;
    this.rescheduleFromCurrentTime();
    this.emitSnapshot();
  }

  setTransitionType(type: TransitionType): void {
    this.transitionType = type;
    this.rescheduleFromCurrentTime();
    this.emitSnapshot();
  }

  setCutMode(mode: CutMode): void {
    this.cutMode = mode;
    this.playFullSong = mode === "full";
    this.rescheduleFromCurrentTime();
    this.emitSnapshot();
  }

  setOverlapSec(sec: number): void {
    this.overlapSec = Math.min(10, Math.max(4, Math.round(sec)));
    this.rescheduleFromCurrentTime();
    this.emitSnapshot();
  }

  setPlayFullSong(enabled: boolean): void {
    this.playFullSong = enabled;
    this.cutMode = enabled ? "full" : "club";
    this.rescheduleFromCurrentTime();
    this.emitSnapshot();
  }

  async blendNow(): Promise<void> {
    if (this.queue.length === 0) return;
    this.scheduler.cancel();
    if (this.cueReady && this.cueIndex !== null) {
      await this.executeTransition(this.overlapSec * 1000);
      return;
    }
    await this.skipNow();
  }

  async setManualCrossfade(ratio01: number): Promise<void> {
    const clamped = Math.min(1, Math.max(0, ratio01));
    this.crossfader = clamped;
    const gains = computeProBlendGains(clamped);
    this.liveVolume = gains.outGain;
    this.cueVolume = gains.inGain;
    this.provider.setVolume(this.liveDeck, gains.outGain);
    this.provider.setVolume(this.cueDeck, gains.inGain);
    if (clamped > 0.05 && this.cueReady) {
      await this.provider.play(this.cueDeck);
    }
    this.emitSnapshot();
  }

  getQueue(): readonly DemoTrack[] {
    return [...this.queue];
  }

  getLockedHeadIndices(): { live: number; cue: number | null } {
    return { live: this.currentIndex, cue: this.cueIndex };
  }

  /**
   * Tail-only re-planning: preserves LIVE (currentIndex) and CUED (cueIndex) tracks,
   * replacing only the unplayed tail after them.
   */
  updateTail(newTail: readonly DemoTrack[]): DemoTrack[] {
    if (this.queue.length === 0) {
      this.queue = [...newTail];
      this.emitSnapshot();
      return [...this.queue];
    }

    const headEnd =
      this.cueIndex !== null && this.cueIndex === this.currentIndex + 1
        ? this.cueIndex + 1
        : this.currentIndex + 1;

    const preservedPrefix = this.queue.slice(0, headEnd);
    this.queue = [...preservedPrefix, ...newTail];
    this.log(
      `Re-planned tail (${newTail.length} tracks); locked live & cued head`
    );
    this.emitSnapshot();
    return [...this.queue];
  }

  /**
   * Explicit mood/language/energy change: replaces all upcoming tracks right after
   * LIVE (replacing the cued track too), applies the mood's auto-cut policy,
   * and immediately re-cues Deck B with the new top track.
   */
  replaceUpcomingAndRecue(
    newTracks: readonly DemoTrack[],
    policy?: {
      cutMode: CutMode;
      transitionType: TransitionType;
      overlapSec: number;
    }
  ): DemoTrack[] {
    if (policy) {
      this.cutMode = policy.cutMode;
      this.playFullSong = policy.cutMode === "full";
      this.transitionType = policy.transitionType;
      this.overlapSec = Math.min(10, Math.max(4, Math.round(policy.overlapSec)));
    }

    if (newTracks.length === 0) {
      this.emitSnapshot();
      return [...this.queue];
    }

    if (
      this.queue.length === 0 ||
      this.status === "idle" ||
      this.status === "error" ||
      this.status === "paused"
    ) {
      if (this.status === "paused") {
        this.clearAsyncTimers();
        void this.provider.stop(this.liveDeck);
        void this.provider.stop(this.cueDeck);
        this.status = "idle";
        this.statusMessage = "Updated playlist to match your mood";
      }
      this.queue = [...newTracks];
      this.currentIndex = 0;
      this.cueIndex = null;
      this.cueReady = false;
      this.emitSnapshot();
      return [...this.queue];
    }

    if (this.status === "blending") {
      return this.updateTail(newTracks);
    }

    const live = this.queue[this.currentIndex];
    const filteredUpcoming = live
      ? newTracks.filter((t) => t.id !== live.id)
      : [...newTracks];
    const nextQueue = live
      ? [live, ...(filteredUpcoming.length > 0 ? filteredUpcoming : newTracks)]
      : [...newTracks];

    this.scheduler.cancel();
    this.queue = nextQueue;
    this.currentIndex = 0;
    this.cueIndex = null;
    this.cueReady = false;
    this.log(`Applied mood change: ${nextQueue.length} tracks updated; re-cueing next deck`);
    this.emitSnapshot();

    this.scheduleCurrentTrackTransition();
    void this.preCueNextTrack();
    return [...this.queue];
  }

  appendTracks(moreTracks: readonly DemoTrack[]): DemoTrack[] {
    this.queue = [...this.queue, ...moreTracks];
    this.log(`Auto-refilled +${moreTracks.length} tracks`);
    this.emitSnapshot();
    return [...this.queue];
  }

  private getEffectiveCutEndSec(track: DemoTrack): number {
    if (this.playFullSong || this.cutMode === "full") {
      return track.durationSec;
    }
    return computeBarAlignedCutWindow({
      hookStart: track.hook.startSec,
      hookEnd: track.hook.endSec,
      bpm: track.bpm,
      cutMode: this.cutMode,
      durationSec: track.durationSec,
    }).endSec;
  }

  private scheduleCurrentTrackTransition(): void {
    const track = this.queue[this.currentIndex];
    if (!track) return;

    const targetEndSec = this.getEffectiveCutEndSec(track);
    const overlap = this.transitionType === "beat-cut" ? 0 : this.overlapSec;
    const triggerAtSec = Math.max(
      track.hook.startSec + 1,
      targetEndSec - overlap
    );
    const currentSec = Math.max(
      track.hook.startSec,
      this.provider.getTime(this.liveDeck)
    );
    let delayMs = Math.max(250, (triggerAtSec - currentSec) * 1000);

    if (this.transitionType === "beat-cut") {
      delayMs = computeBarAlignedDelayMs(delayMs, track.bpm);
    }

    this.jobCounter += 1;
    this.activeJobId = `job-${this.jobCounter}`;
    this.scheduler.schedule(this.activeJobId, delayMs);
  }

  private rescheduleFromCurrentTime(): void {
    if (this.status === "playing") {
      this.scheduleCurrentTrackTransition();
    }
  }

  private async preCueNextTrack(): Promise<void> {
    if (this.queue.length <= 1 || this.destroyed) return;

    let attempts = 0;
    let candidateIdx = (this.currentIndex + 1) % this.queue.length;

    while (attempts < this.queue.length - 1 && !this.destroyed) {
      const nextTrack = this.queue[candidateIdx]!;
      this.cueIndex = candidateIdx;
      this.cueReady = false;
      this.emitSnapshot();

      const deadline = Date.now() + this.adGuardMaxMs;
      let moveToNextTrack = false;

      while (!this.destroyed && Date.now() < deadline) {
        const result = await this.cueTrackWithFallbackResult(
          this.cueDeck,
          nextTrack
        );
        if (result.ok) {
          this.cueReady = true;
          if (this.status === "ad_holding") {
            this.setStatus(
              "playing",
              `Ad cleared — ${nextTrack.title} pre-cued on Deck ${this.cueDeck}`
            );
            this.scheduleCurrentTrackTransition();
          } else {
            this.log(`Pre-cued ${nextTrack.title} on Deck ${this.cueDeck}`);
            this.emitSnapshot();
          }
          return;
        }

        if (result.reason === "ad_detected") {
          this.setStatus(
            "ad_holding",
            "Ad detected - holding current song"
          );
          await this.sleep(this.adRetryIntervalMs);
          continue;
        }

        this.log(`Skipping unplayable track ${nextTrack.title}`);
        moveToNextTrack = true;
        break;
      }

      if (!moveToNextTrack && !this.destroyed) {
        this.log(`Ad-guard 45s elapsed for ${nextTrack.title}, skipping`);
      }

      attempts += 1;
      candidateIdx = (candidateIdx + 1) % this.queue.length;
    }
  }

  private async cueTrackWithFallback(
    deck: DeckId,
    track: DemoTrack
  ): Promise<boolean> {
    const res = await this.cueTrackWithFallbackResult(deck, track);
    return res.ok;
  }

  private async cueTrackWithFallbackResult(
    deck: DeckId,
    track: DemoTrack
  ): Promise<{ ok: boolean; reason?: string }> {
    const candidates = [track.ytId, ...track.altYtIds];
    for (let i = 0; i < candidates.length; i++) {
      const candidateId = candidates[i]!;
      const res = await this.provider.cue(
        deck,
        candidateId,
        track.hook.startSec,
        track.durationSec
      );
      if (res.ok) {
        if (i > 0) {
          this.log(`Embed fallback succeeded for ${track.title} (${candidateId})`);
        }
        return { ok: true };
      }
      if (res.reason === "ad_detected") {
        return { ok: false, reason: "ad_detected" };
      }
      if (res.reason === "embed_blocked") {
        this.log(`Embed blocked (${res.code ?? "101/150"}) on ${candidateId}, trying alt`);
      }
    }
    return { ok: false, reason: "embed_blocked" };
  }

  private async executeTransition(overrideDurationMs?: number): Promise<void> {
    if (this.destroyed || this.status === "blending") return;

    if (!this.cueReady || this.cueIndex === null) {
      this.setStatus(
        "ad_holding",
        "Ad detected - holding current song"
      );
      return;
    }

    const incomingTrack = this.queue[this.cueIndex]!;
    const outDeck = this.liveDeck;
    const inDeck = this.cueDeck;
    const durationMs =
      overrideDurationMs !== undefined
        ? overrideDurationMs
        : this.transitionType === "beat-cut"
          ? 0
          : this.overlapSec * 1000;

    this.setStatus(
      "blending",
      `Transition (${this.transitionType}) -> ${incomingTrack.title}`
    );

    this.provider.setVolume(inDeck, 0);
    await this.provider.play(inDeck);

    if (durationMs > 0) {
      await this.runVolumeRamp(outDeck, inDeck, durationMs, this.transitionType);
    } else {
      this.provider.setVolume(outDeck, 0);
      this.provider.setVolume(inDeck, 1);
    }

    if (this.destroyed) return;

    await this.provider.stop(outDeck);
    this.liveDeck = inDeck;
    this.cueDeck = outDeck;
    this.currentIndex = this.cueIndex;
    this.cueIndex = null;
    this.cueReady = false;
    this.liveVolume = 1;
    this.cueVolume = 0;
    this.crossfader = 0;

    this.setStatus(
      "playing",
      `Playing ${incomingTrack.title} · Deck ${this.liveDeck}`
    );
    this.scheduleCurrentTrackTransition();
    this.startLivePlayheadSync();
    void this.preCueNextTrack();
  }

  private runVolumeRamp(
    outDeck: DeckId,
    inDeck: DeckId,
    durationMs: number,
    mode: TransitionType
  ): Promise<void> {
    return new Promise((resolve) => {
      const startAt = performance.now();

      const step = (now: number) => {
        if (this.destroyed) {
          resolve();
          return;
        }
        const progress = Math.min(1, (now - startAt) / durationMs);
        const gains =
          mode === "dip"
            ? computeDipGains(progress)
            : mode === "pro-blend"
              ? computeProBlendGains(progress)
              : mode === "drop-swap"
                ? computeDropSwapGains(progress)
                : computeEqualPowerGains(progress);

        this.crossfader = progress;
        this.liveVolume = gains.outGain;
        this.cueVolume = gains.inGain;
        this.provider.setVolume(outDeck, gains.outGain);
        this.provider.setVolume(inDeck, gains.inGain);
        this.emitSnapshot();

        if (progress >= 1) {
          this.rafId = null;
          resolve();
          return;
        }
        this.rafId = requestAnimationFrame(step);
      };

      this.rafId = requestAnimationFrame(step);
    });
  }

  private handleProviderEvent(event: PlayerEvent): void {
    if (this.destroyed) return;

    if (event.type === "state" && event.deck === this.liveDeck) {
      if (event.state === "buffering") {
        this.clearStallTimer();
        this.stallTimer = setTimeout(() => {
          if (this.status === "playing") {
            this.setStatus("stalled", "Buffering stall detected — skipping");
            void this.skipNow();
          }
        }, this.stallTimeoutMs);
      } else {
        this.clearStallTimer();
      }
    }

    if (event.type === "seek_rejected") {
      this.log(`Seek rejected on Deck ${event.deck} (target ${event.targetSec}s)`);
      this.emitSnapshot();
    }
  }

  private startLivePlayheadSync(): void {
    if (this.liveSyncTimer !== null) {
      clearInterval(this.liveSyncTimer);
    }
    this.liveSyncTimer = setInterval(() => {
      if (this.destroyed) return;
      if (this.status !== "playing" && this.status !== "ad_holding") return;

      const track = this.queue[this.currentIndex];
      const nowSec = this.provider.getTime(this.liveDeck);
      this.liveTimeSec = nowSec;
      this.onSnapshot?.(this.getSnapshot());

      // Drift guard: if real YouTube playhead passed triggerAtSec while cue is ready, blend immediately.
      if (track && this.status === "playing" && this.cueReady) {
        const targetEndSec = this.getEffectiveCutEndSec(track);
        const overlap = this.transitionType === "beat-cut" ? 0 : this.overlapSec;
        const triggerAtSec = Math.max(
          track.hook.startSec + 1,
          targetEndSec - overlap
        );
        if (nowSec >= triggerAtSec) {
          this.scheduler.cancel();
          void this.executeTransition();
        }
      }
    }, 500);
  }

  private clearStallTimer(): void {
    if (this.stallTimer !== null) {
      clearTimeout(this.stallTimer);
      this.stallTimer = null;
    }
  }

  private clearAsyncTimers(): void {
    this.scheduler.cancel();
    this.clearStallTimer();
    if (this.liveSyncTimer !== null) {
      clearInterval(this.liveSyncTimer);
      this.liveSyncTimer = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.adTimer !== null) {
      clearTimeout(this.adTimer);
      this.adTimer = null;
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
      this.adTimer = setTimeout(resolve, ms);
    });
  }

  destroy(): void {
    this.destroyed = true;
    this.clearAsyncTimers();
    this.unsubProvider?.();
    this.unsubGo?.();
    this.scheduler.destroy();
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.onVisibilityChange);
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("offline", this.onOffline);
      window.removeEventListener("online", this.onOnline);
    }
  }
}
