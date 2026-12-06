import type {
  CueResult,
  DeckId,
  PlayerEvent,
  PlayerProvider,
} from "./types";

interface SpotifyPlayerInstance {
  connect(): Promise<boolean>;
  disconnect(): void;
  pause(): Promise<void>;
  resume(): Promise<void>;
  seek(positionMs: number): Promise<void>;
  setVolume(volume: number): Promise<void>;
  getCurrentState(): Promise<{
    position: number;
    duration: number;
    paused: boolean;
  } | null>;
}

declare global {
  interface Window {
    Spotify?: {
      Player: new (options: {
        name: string;
        getOAuthToken: (cb: (token: string) => void) => void;
        volume?: number;
      }) => SpotifyPlayerInstance;
    };
    onSpotifyWebPlaybackSDKReady?: () => void;
  }
}

export function buildSpotifyPkceAuthUrl(params: {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
}): string {
  const url = new URL("https://accounts.spotify.com/authorize");
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set(
    "scope",
    "streaming user-read-email user-read-private user-modify-playback-state"
  );
  return url.toString();
}

/**
 * SpotifyProvider (Premium, PKCE OAuth, Web Playback SDK):
 * Single-player architecture — supports "dip" transitions only (fade through silence).
 */
export class SpotifyProvider implements PlayerProvider {
  readonly name = "spotify" as const;

  private readonly accessToken: string | null;
  private readonly listeners = new Set<(event: PlayerEvent) => void>();
  private player: SpotifyPlayerInstance | null = null;
  private activeTrackUri: Record<DeckId, string | null> = { A: null, B: null };
  private currentTimeSec = 0;
  private currentDurationSec = 210;

  constructor(accessToken: string | null = null) {
    this.accessToken = accessToken;
  }

  async init(): Promise<void> {
    if (!this.accessToken || typeof window === "undefined") {
      return;
    }

    if (window.Spotify?.Player) {
      this.player = new window.Spotify.Player({
        name: "CueClub Web Player",
        getOAuthToken: (cb) => cb(this.accessToken ?? ""),
        volume: 0.9,
      });
      await this.player.connect();
      this.emit({ type: "ready", deck: "A" });
      this.emit({ type: "ready", deck: "B" });
    }
  }

  async cue(
    deck: DeckId,
    trackId: string,
    startSeconds: number,
    expectedDurationSec?: number
  ): Promise<CueResult> {
    if (!this.accessToken) {
      return { ok: false, reason: "error", code: 401 };
    }
    this.activeTrackUri[deck] = trackId;
    this.currentTimeSec = startSeconds;
    this.currentDurationSec = expectedDurationSec ?? 210;
    return { ok: true };
  }

  async play(deck: DeckId): Promise<void> {
    const uri = this.activeTrackUri[deck];
    if (!uri || !this.accessToken) return;
    await this.player?.resume();
    this.emit({ type: "state", deck, state: "playing" });
  }

  async pause(deck: DeckId): Promise<void> {
    await this.player?.pause();
    this.emit({ type: "state", deck, state: "paused" });
  }

  async stop(deck: DeckId): Promise<void> {
    this.activeTrackUri[deck] = null;
    this.emit({ type: "state", deck, state: "ended" });
  }

  async seekTo(_deck: DeckId, seconds: number): Promise<boolean> {
    this.currentTimeSec = seconds;
    await this.player?.seek(Math.round(seconds * 1000));
    return true;
  }

  setVolume(_deck: DeckId, volume01: number): void {
    const clamped = Math.min(1, Math.max(0, volume01));
    void this.player?.setVolume(clamped);
  }

  mute(): void {
    void this.player?.setVolume(0);
  }

  unMute(): void {
    void this.player?.setVolume(1);
  }

  getTime(): number {
    return this.currentTimeSec;
  }

  getDuration(): number {
    return this.currentDurationSec;
  }

  getVideoId(deck: DeckId): string | null {
    return this.activeTrackUri[deck];
  }

  onEvent(listener: (event: PlayerEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: PlayerEvent): void {
    for (const fn of this.listeners) fn(event);
  }

  destroy(): void {
    this.player?.disconnect();
    this.player = null;
    this.listeners.clear();
  }
}
