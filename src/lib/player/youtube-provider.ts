import type {
  CueResult,
  DeckId,
  PlayerEvent,
  PlayerPlaybackState,
  PlayerProvider,
} from "./types";

export interface YTVideoData {
  readonly video_id?: string;
  readonly title?: string;
}

export interface YTPlayerInstance {
  loadVideoById(options: { videoId: string; startSeconds?: number }): void;
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(volume: number): void;
  mute(): void;
  unMute(): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getVideoData?(): YTVideoData;
  destroy(): void;
}

export interface YTPlayerOptions {
  readonly width?: string | number;
  readonly height?: string | number;
  readonly videoId?: string;
  readonly playerVars?: Record<string, string | number>;
  readonly events?: {
    readonly onReady?: (event: { target: YTPlayerInstance }) => void;
    readonly onStateChange?: (event: {
      data: number;
      target: YTPlayerInstance;
    }) => void;
    readonly onError?: (event: {
      data: number;
      target: YTPlayerInstance;
    }) => void;
  };
}

export interface YTGlobalNamespace {
  readonly Player: new (
    element: HTMLElement,
    options: YTPlayerOptions
  ) => YTPlayerInstance;
  readonly PlayerState?: {
    readonly UNSTARTED: number;
    readonly ENDED: number;
    readonly PLAYING: number;
    readonly PAUSED: number;
    readonly BUFFERING: number;
    readonly CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobalNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const YT_STATES: Record<number, PlayerPlaybackState> = {
  [-1]: "unstarted",
  0: "ended",
  1: "playing",
  2: "paused",
  3: "buffering",
  5: "cued",
};

let ytApiPromise: Promise<YTGlobalNamespace> | null = null;

export function loadYouTubeIframeAPI(): Promise<YTGlobalNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("YouTube IFrame API requires a browser"));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YTGlobalNamespace>((resolve, reject) => {
    const existingReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      existingReady?.();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error("YT.Player missing after IFrame API ready"));
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error("Failed to load YouTube IFrame API"));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

export interface YouTubeProviderOptions {
  readonly cueTimeoutMs?: number;
  readonly apiLoader?: () => Promise<YTGlobalNamespace>;
}

interface PendingCueWaiter {
  readonly expectedVideoId: string;
  readonly expectedDurationSec?: number;
  readonly settle: (result: CueResult) => void;
  readonly timer: ReturnType<typeof setTimeout>;
}

export class YouTubeProvider implements PlayerProvider {
  readonly name = "youtube" as const;

  private readonly cueTimeoutMs: number;
  private readonly apiLoader: () => Promise<YTGlobalNamespace>;
  private readonly listeners = new Set<(event: PlayerEvent) => void>();
  private readonly decks: Partial<Record<DeckId, YTPlayerInstance>> = {};
  private readonly deckReadyPromises: Partial<Record<DeckId, Promise<void>>> = {};
  private readonly expectedIds: Partial<Record<DeckId, string>> = {};
  private readonly cueWaiters: Partial<Record<DeckId, PendingCueWaiter>> = {};
  private destroyed = false;

  constructor(options: YouTubeProviderOptions = {}) {
    this.cueTimeoutMs = options.cueTimeoutMs ?? 12_000;
    this.apiLoader = options.apiLoader ?? loadYouTubeIframeAPI;
  }

  async init(containers: {
    deckA: HTMLElement;
    deckB?: HTMLElement;
  }): Promise<void> {
    this.destroyed = false;
    const YT = await this.apiLoader();

    const tasks: Promise<void>[] = [];
    this.deckReadyPromises.A = this.createDeck("A", YT, containers.deckA);
    tasks.push(this.deckReadyPromises.A);

    if (containers.deckB) {
      this.deckReadyPromises.B = this.createDeck("B", YT, containers.deckB);
      tasks.push(this.deckReadyPromises.B);
    }

    await Promise.all(tasks);
  }

  private createDeck(
    deck: DeckId,
    YT: YTGlobalNamespace,
    container: HTMLElement
  ): Promise<void> {
    return new Promise((resolve) => {
      // Mount into a fresh child node so YT.Player replacing the node with <iframe>
      // never detaches React's own ref container (critical under React 19 StrictMode).
      const mountNode = document.createElement("div");
      mountNode.style.width = "100%";
      mountNode.style.height = "100%";
      container.replaceChildren(mountNode);

      let settled = false;
      const settleReady = (instance: YTPlayerInstance) => {
        if (settled) return;
        settled = true;
        if (this.destroyed) {
          if (typeof instance.destroy === "function") instance.destroy();
          resolve();
          return;
        }
        this.decks[deck] = instance;
        if (typeof instance.mute === "function") {
          instance.mute();
        }
        this.emit({ type: "ready", deck });
        resolve();
      };

      const player = new YT.Player(mountNode, {
        width: "100%",
        height: "100%",
        playerVars: {
          autoplay: 0,
          controls: 1,
          enablejsapi: 1,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          origin:
            typeof window !== "undefined" ? window.location.origin : "",
        },
        events: {
          onReady: (e) => {
            settleReady(e.target);
          },
          onStateChange: (e) => {
            this.handleStateChange(deck, e.data, e.target);
          },
          onError: (e) => {
            this.handleError(deck, e.data);
          },
        },
      });

      // Only assign immediately if methods are already synchronous (e.g. unit test stubs)
      if (typeof player.mute === "function") {
        this.decks[deck] = player;
      }
    });
  }

  private handleStateChange(
    deck: DeckId,
    rawState: number,
    player: YTPlayerInstance
  ): void {
    if (this.destroyed) return;
    const mapped = YT_STATES[rawState] ?? "unstarted";
    this.emit({ type: "state", deck, state: mapped });

    const waiter = this.cueWaiters[deck];
    if (!waiter || mapped !== "playing") return;

    const actualId = player.getVideoData?.()?.video_id ?? null;
    const actualDuration = player.getDuration();

    const idMismatch =
      actualId !== null &&
      actualId !== "" &&
      actualId !== waiter.expectedVideoId;

    const durationSuspicious =
      waiter.expectedDurationSec !== undefined &&
      actualDuration > 0 &&
      (actualDuration < waiter.expectedDurationSec * 0.45 ||
        actualDuration > waiter.expectedDurationSec * 2.2);

    if (idMismatch || durationSuspicious) {
      this.clearCueWaiter(deck);
      this.emit({
        type: "ad_detected",
        deck,
        expectedId: waiter.expectedVideoId,
        actualId,
      });
      waiter.settle({ ok: false, reason: "ad_detected" });
      return;
    }

    // Buffer is warm: pause immediately and remain muted until transition/play.
    player.pauseVideo();
    player.mute();
    this.clearCueWaiter(deck);
    waiter.settle({ ok: true });
  }

  private handleError(deck: DeckId, code: number): void {
    if (this.destroyed) return;
    const videoId = this.expectedIds[deck] ?? "";
    const isEmbedBlocked = code === 101 || code === 150;

    this.emit(
      isEmbedBlocked
        ? { type: "embed_blocked", deck, videoId, code }
        : { type: "error", deck, videoId, code }
    );

    const waiter = this.cueWaiters[deck];
    if (waiter) {
      this.clearCueWaiter(deck);
      waiter.settle({
        ok: false,
        reason: isEmbedBlocked ? "embed_blocked" : "error",
        code,
      });
    }
  }

  private clearCueWaiter(deck: DeckId): void {
    const waiter = this.cueWaiters[deck];
    if (waiter) {
      clearTimeout(waiter.timer);
      delete this.cueWaiters[deck];
    }
  }

  async cue(
    deck: DeckId,
    videoId: string,
    startSeconds: number,
    expectedDurationSec?: number
  ): Promise<CueResult> {
    if (this.deckReadyPromises[deck]) {
      await this.deckReadyPromises[deck];
    }
    const player = this.decks[deck];
    if (!player || typeof player.loadVideoById !== "function") {
      return { ok: false, reason: "error" };
    }

    this.clearCueWaiter(deck);
    this.expectedIds[deck] = videoId;

    return new Promise<CueResult>((resolve) => {
      const timer = setTimeout(() => {
        const currentId = player.getVideoData?.()?.video_id ?? null;
        this.clearCueWaiter(deck);
        if (currentId && currentId !== videoId) {
          this.emit({
            type: "ad_detected",
            deck,
            expectedId: videoId,
            actualId: currentId,
          });
          resolve({ ok: false, reason: "ad_detected" });
          return;
        }
        resolve({ ok: false, reason: "timeout" });
      }, this.cueTimeoutMs);

      this.cueWaiters[deck] = {
        expectedVideoId: videoId,
        expectedDurationSec,
        settle: resolve,
        timer,
      };

      if (typeof player.mute === "function") {
        player.mute();
      }
      player.loadVideoById({ videoId, startSeconds });
    });
  }

  async play(deck: DeckId): Promise<void> {
    const player = this.decks[deck];
    if (!player || typeof player.playVideo !== "function") return;
    player.playVideo();

    // Wait briefly until the iframe enters PLAYING (1) so rAF crossfades
    // never waste their first ~500ms while YouTube unpauses.
    const deadline = Date.now() + 600;
    while (
      !this.destroyed &&
      typeof player.getPlayerState === "function" &&
      player.getPlayerState() !== 1 &&
      Date.now() < deadline
    ) {
      await new Promise((r) => setTimeout(r, 40));
    }
  }

  async pause(deck: DeckId): Promise<void> {
    this.decks[deck]?.pauseVideo();
  }

  async stop(deck: DeckId): Promise<void> {
    this.clearCueWaiter(deck);
    const player = this.decks[deck];
    if (!player) return;
    if (typeof player.mute === "function") player.mute();
    if (typeof player.stopVideo === "function") player.stopVideo();
  }

  async seekTo(deck: DeckId, seconds: number): Promise<boolean> {
    const player = this.decks[deck];
    if (!player) return false;
    try {
      player.seekTo(seconds, true);
      const actualSec = player.getCurrentTime();
      if (Math.abs(actualSec - seconds) > 15 && seconds > 5) {
        // Give async seek one animation frame before judging rejection
        await new Promise((r) => setTimeout(r, 120));
        const after = player.getCurrentTime();
        if (Math.abs(after - seconds) > 15) {
          this.emit({
            type: "seek_rejected",
            deck,
            targetSec: seconds,
            actualSec: after,
          });
          return false;
        }
      }
      return true;
    } catch {
      this.emit({
        type: "seek_rejected",
        deck,
        targetSec: seconds,
        actualSec: player.getCurrentTime(),
      });
      return false;
    }
  }

  setVolume(deck: DeckId, volume01: number): void {
    const player = this.decks[deck];
    if (!player || typeof player.setVolume !== "function") return;
    const clamped = Math.min(1, Math.max(0, volume01));
    if (clamped <= 0.001) {
      player.setVolume(0);
      if (typeof player.mute === "function") player.mute();
    } else {
      if (typeof player.unMute === "function") player.unMute();
      player.setVolume(Math.round(clamped * 100));
    }
  }

  mute(deck: DeckId): void {
    const player = this.decks[deck];
    if (player && typeof player.mute === "function") player.mute();
  }

  unMute(deck: DeckId): void {
    const player = this.decks[deck];
    if (player && typeof player.unMute === "function") player.unMute();
  }

  getTime(deck: DeckId): number {
    const player = this.decks[deck];
    return player && typeof player.getCurrentTime === "function"
      ? player.getCurrentTime()
      : 0;
  }

  getDuration(deck: DeckId): number {
    const player = this.decks[deck];
    return player && typeof player.getDuration === "function"
      ? player.getDuration()
      : 0;
  }

  getVideoId(deck: DeckId): string | null {
    const player = this.decks[deck];
    return player && typeof player.getVideoData === "function"
      ? player.getVideoData()?.video_id ?? null
      : null;
  }

  onEvent(listener: (event: PlayerEvent) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(event: PlayerEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  destroy(): void {
    this.destroyed = true;
    this.clearCueWaiter("A");
    this.clearCueWaiter("B");
    if (this.decks.A && typeof this.decks.A.destroy === "function") {
      this.decks.A.destroy();
    }
    if (this.decks.B && typeof this.decks.B.destroy === "function") {
      this.decks.B.destroy();
    }
    delete this.decks.A;
    delete this.decks.B;
    this.listeners.clear();
  }
}
