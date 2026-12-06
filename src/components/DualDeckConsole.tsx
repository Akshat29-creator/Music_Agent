"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Disc3,
  FastForward,
  Flame,
  Heart,
  MessageSquareQuote,
  Pause,
  Play,
  Radio,
  Rewind,
  Sliders,
} from "lucide-react";
import { getEnergyAccent } from "@/lib/design-tokens";
import { triggerHaptic } from "@/lib/haptics";
import { resolveAutoCutPolicy } from "@/lib/player/auto-cut";
import { TransitionEngine } from "@/lib/player/transition-engine";
import { YouTubeProvider } from "@/lib/player/youtube-provider";
import { SpotifyProvider } from "@/lib/player/spotify-provider";
import type { DemoTrack, TransitionType } from "@/lib/player/types";
import { computeBarAlignedCutWindow, type CutMode } from "@/lib/transition-math";
import type { TrackReviewsSummary } from "@/lib/youtube/data-api";
import type { AgentPlan } from "@/lib/agent/schemas";
import type { SavedSet } from "@/lib/db/sets-repo";
import { saveLastSet } from "@/lib/reliability/session-storage";
import {
  acquireScreenWakeLock,
  syncMediaSession,
} from "@/lib/reliability/media-session";
import {
  ALL_MOOD_THEMES,
  LANGUAGE_OPTIONS,
  resolveMoodTheme,
  type MoodTheme,
} from "@/lib/themes/mood-themes";
import { AmbientMoodBackdrop } from "@/components/AmbientMoodBackdrop";
import { CrowdHostPanel } from "@/components/CrowdHostPanel";
import { DevPanel } from "@/components/DevPanel";
import { DjAgentPanel } from "@/components/DjAgentPanel";
import { EnergyDirector } from "@/components/EnergyDirector";
import { HeroStage } from "@/components/HeroStage";
import { RecapCardModal } from "@/components/RecapCardModal";
import { SortableQueue } from "@/components/SortableQueue";
import { usePlayerStore } from "@/store/player-store";

interface DualDeckConsoleProps {
  readonly vibe: string;
  readonly lane: string;
  readonly moodId?: string;
  readonly initialLangs?: readonly string[];
  readonly initialEra?: "all" | "latest" | "retro" | "aunty-safe";
  readonly initialEnergyBand?: "chill" | "build" | "peak" | "bangers";
  readonly initialTransition?: TransitionType;
  readonly initialCutMode?: CutMode;
  readonly demoMode?: boolean;
  readonly initialSetSlug?: string;
  readonly initialSavedSet?: SavedSet | null;
  readonly lanOrigin?: string | null;
  readonly initialPlannedTracks?: readonly DemoTrack[];
  readonly initialSetName?: string;
  readonly initialEnergyCurve?: readonly number[];
}

export function DualDeckConsole({
  vibe,
  lane,
  moodId,
  initialLangs = [],
  initialEra = "all",
  initialEnergyBand,
  initialTransition = "pro-blend",
  initialCutMode = "club",
  demoMode = false,
  initialSetSlug,
  initialSavedSet = null,
  lanOrigin = null,
  initialPlannedTracks,
  initialSetName,
  initialEnergyCurve,
}: DualDeckConsoleProps) {
  const deckARef = useRef<HTMLDivElement | null>(null);
  const deckBRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TransitionEngine | null>(null);
  const providerRef = useRef<YouTubeProvider | null>(null);
  const [providerReady, setProviderReady] = useState(false);
  const [agentBusy, setAgentBusy] = useState(false);
  const [streamedSteps, setStreamedSteps] = useState<string[]>([]);
  const [fireCount, setFireCount] = useState(initialSavedSet?.fireCount ?? 0);
  const [recapOpen, setRecapOpen] = useState(false);
  const [activeMood, setActiveMood] = useState<MoodTheme>(() =>
    resolveMoodTheme(moodId ?? lane)
  );
  const [activeLane, setActiveLane] = useState<string>(lane);
  const [activeVibe, setActiveVibe] = useState<string>(vibe);
  const [activeLangs, setActiveLangs] = useState<string[]>(() =>
    [...initialLangs]
  );
  const [energyBand, setEnergyBand] = useState<
    "chill" | "build" | "peak" | "bangers"
  >(() => initialEnergyBand ?? resolveMoodTheme(moodId ?? lane).energyBand);
  const [selectedEra, setSelectedEra] = useState<
    "all" | "latest" | "retro" | "aunty-safe"
  >(initialEra);
  const [trackReviews, setTrackReviews] = useState<TrackReviewsSummary | null>(
    null
  );
  const requestSeqRef = useRef(0);
  const [aiStatusBanner, setAiStatusBanner] = useState<string>(() =>
    initialPlannedTracks
      ? `Queued ${initialPlannedTracks.length} ${resolveMoodTheme(moodId ?? lane).label} tracks`
      : ""
  );
  const [providerMode, setProviderMode] = useState<"youtube" | "spotify">(
    "youtube"
  );
  const [sessionId, setSessionId] = useState<string>("sess-pending");
  const [setSlug, setSetSlug] = useState<string>(
    () => initialSetSlug ?? "cueclub-live"
  );
  const [peakTimeLabel, setPeakTimeLabel] = useState<string>("--:--");
  const refillingRef = useRef(false);
  const liveTimeRef = useRef(0);
  const liveTrackRef = useRef<DemoTrack | null>(null);
  const snapshotMetaRef = useRef<{
    status: string;
    currentIndex: number;
    cueIndex: number | null;
  }>({ status: "idle", currentIndex: 0, cueIndex: null });
  const tracksRef = useRef<readonly DemoTrack[]>([]);

  // Initialize non-deterministic client identifiers after hydration to guarantee SSR parity
  useEffect(() => {
    setSessionId(
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `sess-${Date.now()}`
    );
    if (!initialSetSlug) {
      setSetSlug(`cueclub-${Math.random().toString(36).slice(2, 6)}`);
    }
  }, [initialSetSlug]);

  useEffect(() => {
    setPeakTimeLabel(
      new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    );
  }, [recapOpen]);

  const sendTelemetry = useCallback(
    (event: "play_start" | "skip" | "replay" | "fire" | "listen_through", trackId: string, atSec: number) => {
      void fetch("/api/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackId,
          sessionId,
          event,
          atSec: Math.max(0, atSec),
        }),
      }).catch(() => {});
    },
    [sessionId]
  );

  const [hydratedInitial, setHydratedInitial] = useState(false);
  const setName = usePlayerStore((s) => s.setName);
  const storeTracks = usePlayerStore((s) => s.tracks);
  const tracks =
    !hydratedInitial && initialPlannedTracks && initialPlannedTracks.length > 0
      ? initialPlannedTracks
      : storeTracks;
  const snapshot = usePlayerStore((s) => s.snapshot);
  const energyCurve = usePlayerStore((s) => s.energyCurve);
  const excludedArtists = usePlayerStore((s) => s.excludedArtists);
  const dedication = usePlayerStore((s) => s.dedication);
  const setSnapshot = usePlayerStore((s) => s.setSnapshot);
  const setTracks = usePlayerStore((s) => s.setTracks);
  const setEnergyCurve = usePlayerStore((s) => s.setEnergyCurve);
  const setMeta = usePlayerStore((s) => s.setMeta);

  const liveTrack = tracks[snapshot.currentIndex] ?? tracks[0]!;
  const cueTrack =
    snapshot.cueIndex !== null ? tracks[snapshot.cueIndex] ?? null : null;

  liveTimeRef.current = snapshot.liveTimeSec;
  liveTrackRef.current = liveTrack;
  snapshotMetaRef.current = {
    status: snapshot.status,
    currentIndex: snapshot.currentIndex,
    cueIndex: snapshot.cueIndex,
  };
  tracksRef.current = tracks;

  const autoPolicy = resolveAutoCutPolicy({
    moodId: activeMood.id,
    lane: activeLane,
    energyBand,
    trackEnergy: liveTrack.energy,
  });

  const targetEndSec = snapshot.playFullSong
    ? liveTrack.durationSec
    : snapshot.cutMode === "standard"
      ? liveTrack.hook.endSec
      : computeBarAlignedCutWindow({
          hookStart: liveTrack.hook.startSec,
          hookEnd: liveTrack.hook.endSec,
          bpm: liveTrack.bpm,
          cutMode: snapshot.cutMode,
          durationSec: liveTrack.durationSec,
        }).endSec;
  const effectiveOverlap =
    snapshot.transitionType === "beat-cut" ? 0 : snapshot.overlapSec;
  const triggerAtSec = Math.max(
    liveTrack.hook.startSec + 1,
    targetEndSec - effectiveOverlap
  );
  const secondsUntilBlend = Math.max(
    0,
    Math.ceil(triggerAtSec - Math.max(liveTrack.hook.startSec, snapshot.liveTimeSec))
  );

  // Fetch YouTube Music engagement & listener reviews for the currently selected track + mood
  useEffect(() => {
    if (demoMode || !liveTrack.ytId) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void fetch(
        `/api/youtube/reviews?ytId=${encodeURIComponent(liveTrack.ytId)}&mood=${encodeURIComponent(activeMood.id)}`
      )
        .then(async (res) => {
          if (!res.ok) return null;
          return (await res.json()) as TrackReviewsSummary;
        })
        .then((data) => {
          if (!cancelled && data) setTrackReviews(data);
        })
        .catch(() => {});
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeMood.id, demoMode, liveTrack.ytId]);

  useEffect(() => {
    const accent = getEnergyAccent(liveTrack.energy);
    document.documentElement.style.setProperty(
      "--accent-energy",
      activeMood.accent || accent.primary
    );
    document.documentElement.style.setProperty(
      "--accent-energy-glow",
      activeMood.accentGlow || accent.glow
    );
    document.documentElement.style.setProperty(
      "--bpm-pulse-ms",
      `${Math.round(60_000 / Math.max(40, liveTrack.bpm))}ms`
    );
    document.documentElement.style.setProperty(
      "--mood-panel",
      activeMood.panelBg
    );
    document.documentElement.style.setProperty(
      "--mood-surface",
      activeMood.panelSurface
    );
    document.documentElement.style.setProperty(
      "--mood-border",
      activeMood.cardBorder
    );
  }, [activeMood, liveTrack.bpm, liveTrack.energy]);

  useEffect(() => {
    const containerA = deckARef.current;
    const containerB = deckBRef.current;
    if (!containerA || !containerB) return;

    let cancelled = false;
    const provider =
      providerMode === "spotify"
        ? new SpotifyProvider(null)
        : new YouTubeProvider();
    const engine = new TransitionEngine({
      provider,
      onSnapshot: (next) => {
        if (!cancelled) setSnapshot(next);
      },
    });
    if (providerMode === "spotify") {
      engine.setTransitionType("dip");
    } else {
      const bootTheme = resolveMoodTheme(moodId ?? lane);
      const bootPolicy = resolveAutoCutPolicy({
        moodId: bootTheme.id,
        lane,
        energyBand: initialEnergyBand ?? bootTheme.energyBand,
      });
      engine.setTransitionType(
        demoMode ? initialTransition : bootPolicy.transitionType
      );
      engine.setCutMode(demoMode ? initialCutMode : bootPolicy.cutMode);
      engine.setOverlapSec(bootPolicy.overlapSec);
    }

    providerRef.current = provider as unknown as YouTubeProvider;
    engineRef.current = engine;

    provider
      .init({ deckA: containerA, deckB: containerB })
      .then(() => {
        if (!cancelled) {
          setProviderReady(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setProviderReady(false);
        }
      });

    return () => {
      cancelled = true;
      engine.destroy();
      provider.destroy();
      engineRef.current = null;
      providerRef.current = null;
    };
  }, [
    demoMode,
    initialCutMode,
    initialEnergyBand,
    initialTransition,
    lane,
    moodId,
    providerMode,
    setSnapshot,
  ]);

  // Save 6h resumable session, Wake Lock, Media Session, and track-change telemetry
  useEffect(() => {
    saveLastSet({
      slug: setSlug,
      setName,
      vibe: activeVibe,
      lane: activeLane,
      currentIndex: snapshot.currentIndex,
      tracks,
    });

    if (snapshot.status === "playing") {
      sendTelemetry("play_start", liveTrack.id, liveTrack.hook.startSec);
    }

    syncMediaSession(liveTrack, {
      onPlay: () => void engineRef.current?.resume(),
      onPause: () => void engineRef.current?.pause(),
      onNext: () => void engineRef.current?.skipNow(),
      onPrev: () => void engineRef.current?.previous(),
    });
  }, [
    activeLane,
    activeVibe,
    liveTrack,
    sendTelemetry,
    setName,
    setSlug,
    snapshot.currentIndex,
    snapshot.status,
    tracks,
  ]);

  useEffect(() => {
    let wakeLock: { release(): Promise<void> } | null = null;
    if (snapshot.status === "playing" || snapshot.status === "blending") {
      void acquireScreenWakeLock().then((wl) => {
        wakeLock = wl;
      });
    }
    return () => {
      void wakeLock?.release();
    };
  }, [snapshot.status]);

  // Keyboard shortcuts (Space: play/pause, ArrowRight: skip, F: fire)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const meta = snapshotMetaRef.current;
      const track = liveTrackRef.current;
      if (e.code === "Space") {
        e.preventDefault();
        if (meta.status === "playing") {
          void engineRef.current?.pause();
        } else if (meta.status === "paused") {
          void engineRef.current?.resume();
        }
      } else if (e.code === "ArrowRight" && meta.status !== "idle") {
        void engineRef.current?.skipNow();
      } else if (e.key.toLowerCase() === "f" && track) {
        triggerHaptic(22);
        setFireCount((c) => c + 1);
        sendTelemetry("fire", track.id, liveTimeRef.current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sendTelemetry]);

  const syncUrlParams = useCallback(
    (next: {
      vibe: string;
      lane: string;
      moodId: string;
      langs: readonly string[];
      era: "all" | "latest" | "retro" | "aunty-safe";
      band: "chill" | "build" | "peak" | "bangers";
      curve: readonly number[];
    }) => {
      if (typeof window === "undefined" || demoMode) return;
      const params = new URLSearchParams({
        vibe: next.vibe,
        lane: next.lane,
        mood: next.moodId,
        era: next.era,
        band: next.band,
        curve: next.curve.join(","),
      });
      if (next.langs.length > 0) {
        params.set("langs", next.langs.join(","));
      }
      window.history.replaceState(null, "", `/play?${params.toString()}`);
    },
    [demoMode]
  );

  const runAgentRequest = useCallback(
    async (opts: {
      mode: "plan" | "replan" | "refill";
      prompt: string;
      curveOverride?: number[];
      laneOverride?: string;
      langsOverride?: string[];
      moodOverride?: MoodTheme;
      energyBandOverride?: "chill" | "build" | "peak" | "bangers";
      eraOverride?: "all" | "latest" | "retro" | "aunty-safe";
      applyToPlaylistNow?: boolean;
      peakNow?: boolean;
    }) => {
      const reqId = ++requestSeqRef.current;
      setAgentBusy(true);
      setStreamedSteps([]);

      // Resolve updated controls cleanly so prompt, lane, URL, and Auto-Cut policy stay in sync
      const lower = opts.prompt.toLowerCase();
      let nextBand = opts.energyBandOverride ?? energyBand;
      if (opts.peakNow || /more energy|peak|banger/i.test(lower)) {
        nextBand = "bangers";
        setEnergyBand("bangers");
      } else if (/slow it down|chill|sufi|dinner/i.test(lower)) {
        nextBand = "chill";
        setEnergyBand("chill");
      }

      let nextMood = opts.moodOverride ?? activeMood;
      if (!opts.moodOverride) {
        if (/chill|sufi|dinner/i.test(lower)) {
          nextMood = resolveMoodTheme("chill-dinner");
        } else if (/retro|aunt/i.test(lower)) {
          nextMood = resolveMoodTheme("sangeet");
        } else if (/gym|workout/i.test(lower)) {
          nextMood = resolveMoodTheme("gym");
        } else if (/garba|dandiya/i.test(lower)) {
          nextMood = resolveMoodTheme("garba");
        }
      }
      setActiveMood(nextMood);

      const nextLane = opts.laneOverride ?? nextMood.lane ?? activeLane;
      const nextLangs = opts.langsOverride ?? activeLangs;
      const nextEra = opts.eraOverride ?? selectedEra;
      const nextCurve = opts.curveOverride ?? energyCurve;

      if (opts.applyToPlaylistNow) {
        setActiveLane(nextLane);
        setActiveVibe(opts.prompt);
        syncUrlParams({
          vibe: opts.prompt,
          lane: nextLane,
          moodId: nextMood.id,
          langs: nextLangs,
          era: nextEra,
          band: nextBand,
          curve: nextCurve,
        });
      }

      const nextPolicy = resolveAutoCutPolicy({
        moodId: nextMood.id,
        lane: nextLane,
        energyBand: nextBand,
      });

      if (engineRef.current && providerMode !== "spotify") {
        engineRef.current.setCutMode(nextPolicy.cutMode);
        engineRef.current.setTransitionType(nextPolicy.transitionType);
        engineRef.current.setOverlapSec(nextPolicy.overlapSec);
      }

      try {
        const res = await fetch("/api/agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: opts.mode,
            prompt: opts.prompt,
            lane: nextLane,
            langs: nextLangs,
            moodId: nextMood.id,
            era: nextEra,
            energyBand: nextBand,
            energyCurve: nextCurve,
            targetCount: opts.mode === "refill" ? 15 : 30,
            lockedTrackIds: opts.applyToPlaylistNow
              ? tracks.slice(snapshot.currentIndex, snapshot.currentIndex + 1).map((t) => t.id)
              : tracks.slice(snapshot.currentIndex, snapshot.currentIndex + 2).map((t) => t.id),
            recentTrackIds: tracks.slice(-10).map((t) => t.id),
            excludeArtists: excludedArtists,
            peakNow: Boolean(opts.peakNow),
          }),
        });

        if (!res.body) return;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.trim() || reqId !== requestSeqRef.current) continue;
            const msg = JSON.parse(line) as
              | { type: "step"; text: string }
              | { type: "plan"; plan: AgentPlan; tracks: DemoTrack[] };

            if (msg.type === "step") {
              setStreamedSteps((prev) => [...prev, msg.text]);
            } else if (msg.type === "plan") {
              setMeta({
                setName: msg.plan.setName,
                excludedArtists: msg.plan.excludedArtists,
                dedication: msg.plan.dedication ?? undefined,
              });

              if (opts.applyToPlaylistNow) {
                const updated =
                  engineRef.current && engineRef.current.getQueue().length > 0
                    ? engineRef.current.replaceUpcomingAndRecue(msg.tracks, nextPolicy)
                    : msg.tracks;
                setTracks(updated);
                const isLive = snapshot.status === "playing" || snapshot.status === "ad_holding";
                setAiStatusBanner(
                  isLive
                    ? `Playlist & Deck B switched to ${nextMood.label} (${nextLangs.join(", ") || "All"}): "${msg.tracks[0]?.title}" cued next`
                    : `Playlist updated (${msg.tracks.length} ${nextMood.label} hits)`
                );
              } else if (opts.mode === "plan" && snapshot.status === "idle") {
                setTracks(msg.tracks);
                setAiStatusBanner(
                  `AI Conductor queued ${msg.tracks.length} ${nextMood.label} tracks`
                );
              } else if (opts.mode === "refill") {
                const updated =
                  engineRef.current && engineRef.current.getQueue().length > 0
                    ? engineRef.current.appendTracks(msg.tracks)
                    : [...tracks, ...msg.tracks];
                setTracks(updated);
              } else {
                const headEnd =
                  snapshot.cueIndex !== null &&
                  snapshot.cueIndex === snapshot.currentIndex + 1
                    ? snapshot.cueIndex + 1
                    : snapshot.currentIndex + 1;
                const updated =
                  engineRef.current && engineRef.current.getQueue().length > 0
                    ? engineRef.current.updateTail(msg.tracks)
                    : [...tracks.slice(0, headEnd), ...msg.tracks];
                setTracks(updated);
                setAiStatusBanner(
                  `Re-mixed ${msg.tracks.length} upcoming tracks for "${opts.prompt}"`
                );
              }
            }
          }
        }
      } finally {
        if (reqId === requestSeqRef.current) {
          setAgentBusy(false);
        }
      }
    },
    [
      activeLane,
      activeLangs,
      activeMood,
      energyBand,
      energyCurve,
      excludedArtists,
      providerMode,
      selectedEra,
      setMeta,
      setTracks,
      snapshot.cueIndex,
      snapshot.currentIndex,
      snapshot.status,
      syncUrlParams,
      tracks,
    ]
  );

  // Hydrate saved set, demo tracks, or instant SSR mood-matched 30-track queue on mount
  const initialPlannedRef = useRef(false);
  useEffect(() => {
    if (initialPlannedRef.current) return;
    initialPlannedRef.current = true;

    if (initialSavedSet && initialSavedSet.tracks.length > 0) {
      setTracks(initialSavedSet.tracks);
      setEnergyCurve(initialSavedSet.energyCurve);
      setMeta({
        setName: initialSavedSet.name,
        dedication: initialSavedSet.dedication,
      });
      setHydratedInitial(true);
      return;
    }

    if (demoMode) {
      void import("@/lib/player/demo-tracks").then(({ DEMO_TRACKS }) => {
        setTracks(DEMO_TRACKS);
        setHydratedInitial(true);
      });
      return;
    }

    if (initialPlannedTracks && initialPlannedTracks.length > 0) {
      setTracks(initialPlannedTracks);
      if (initialEnergyCurve) setEnergyCurve([...initialEnergyCurve]);
      if (initialSetName) setMeta({ setName: initialSetName });
      setStreamedSteps([
        `mood_gate -> ${initialPlannedTracks.length} tracks matched for ${activeMood.label}`,
        `dj-rules -> Camelot harmonic + BPM ±12% + energy arc ready`,
      ]);
      setHydratedInitial(true);
      return;
    }

    setHydratedInitial(true);
    void runAgentRequest({ mode: "plan", prompt: vibe });
  }, [
    activeMood.label,
    demoMode,
    initialEnergyCurve,
    initialPlannedTracks,
    initialSavedSet,
    initialSetName,
    runAgentRequest,
    setEnergyCurve,
    setMeta,
    setTracks,
    vibe,
  ]);

  // Persist live set state for Share Links, Crowd Mode, and Party Screen TV Mode
  useEffect(() => {
    if (tracks.length === 0) return;
    const timer = setTimeout(() => {
      void fetch("/api/sets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: setSlug,
          name: setName,
          lane: activeLane,
          vibe: activeVibe,
          tracks,
          energyCurve,
          currentIndex: snapshot.currentIndex,
          fireCount,
          dedication,
        }),
      }).catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [
    activeLane,
    activeVibe,
    dedication,
    energyCurve,
    fireCount,
    setName,
    setSlug,
    snapshot.currentIndex,
    tracks,
  ]);

  // Endless refill: keep queue ~30 tracks ahead whenever remaining < 15
  useEffect(() => {
    if (demoMode || snapshot.status === "idle" || refillingRef.current) return;
    const remaining = tracks.length - snapshot.currentIndex;
    if (remaining < 15) {
      refillingRef.current = true;
      void runAgentRequest({
        mode: "refill",
        prompt: `${activeVibe} (seamless endless refill)`,
      }).finally(() => {
        refillingRef.current = false;
      });
    }
  }, [
    activeVibe,
    demoMode,
    runAgentRequest,
    snapshot.currentIndex,
    snapshot.status,
    tracks.length,
  ]);

  const handleStartOrToggle = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (snapshot.status === "idle" || snapshot.status === "error") {
      await engine.startSet(tracks, 0);
      return;
    }
    if (snapshot.status === "paused") {
      await engine.resume();
      return;
    }
    await engine.pause();
  };

  const handleSyncCrowdCounts = useCallback((crowdFire: number) => {
    setFireCount((prev) => Math.max(prev, crowdFire));
  }, []);

  const handleOpenRecap = useCallback(() => {
    setRecapOpen(true);
  }, []);

  const handleApproveCrowdRequest = useCallback(
    async (req: {
      trackTitle: string;
      trackId: string;
      guestName: string;
      votes: number;
      dedication: string | null;
    }) => {
      const res = await fetch(
        `/api/catalog?search=${encodeURIComponent(req.trackTitle)}`
      );
      if (!res.ok) return;
      const data = (await res.json()) as { tracks: DemoTrack[] };
      const found =
        data.tracks.find((t) => t.id === req.trackId) ?? data.tracks[0];
      if (!found) return;

      const meta = snapshotMetaRef.current;
      const currentTracks = tracksRef.current;
      const headEnd =
        meta.cueIndex !== null && meta.cueIndex === meta.currentIndex + 1
          ? meta.cueIndex + 1
          : meta.currentIndex + 1;

      const approvedTrack: DemoTrack = {
        ...found,
        reason: `Crowd request by ${req.guestName} (${req.votes} votes)`,
      };
      const newTail = [approvedTrack, ...currentTracks.slice(headEnd)];
      const updated =
        engineRef.current && engineRef.current.getQueue().length > 0
          ? engineRef.current.updateTail(newTail)
          : [...currentTracks.slice(0, headEnd), ...newTail];
      setTracks(updated);

      if (req.dedication) {
        setMeta({
          dedication: {
            to: req.dedication,
            message: `From ${req.guestName}`,
          },
        });
      }
    },
    [setMeta, setTracks]
  );

  const deckAVol =
    snapshot.liveDeck === "A" ? snapshot.liveVolume : snapshot.cueVolume;
  const deckBVol =
    snapshot.liveDeck === "B" ? snapshot.liveVolume : snapshot.cueVolume;

  return (
    <main
      data-testid="console-mood-shell"
      data-mood={activeMood.id}
      data-visual-variant={activeMood.visualVariant}
      className="relative mx-auto max-w-6xl px-5 pb-28 py-8 sm:px-8 sm:pb-12"
    >
      <AmbientMoodBackdrop theme={activeMood} />
      <div className="relative z-10">
      {/* Screen-reader track announcement region */}
      <div className="sr-only" aria-live="polite">
        Now playing {liveTrack.title} by {liveTrack.artist}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-[#b8b8cc] transition-transform duration-150 hover:scale-[1.02] hover:text-[#f6f6fb]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to CueClub
          </Link>

          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-[#161624] p-1">
            <button
              type="button"
              onClick={() => setProviderMode("youtube")}
              className={`rounded-full px-3 py-1 font-mono text-[11px] ${
                providerMode === "youtube"
                  ? "bg-[var(--accent-energy)] font-bold text-[#07070b]"
                  : "text-[#b8b8cc]"
              }`}
            >
              YouTube Dual-Deck
            </button>
            <button
              type="button"
              data-testid="spotify-mode-btn"
              onClick={() => setProviderMode("spotify")}
              className={`rounded-full px-3 py-1 font-mono text-[11px] ${
                providerMode === "spotify"
                  ? "bg-emerald-400 font-bold text-[#07070b]"
                  : "text-[#b8b8cc]"
              }`}
            >
              Spotify (Dip)
            </button>
          </div>
        </div>

        <div
          role="status"
          aria-live="polite"
          data-testid="engine-status-chip"
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-mono text-xs ${
            snapshot.status === "ad_holding"
              ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
              : snapshot.status === "offline" || snapshot.status === "stalled"
                ? "border-rose-400/50 bg-rose-500/15 text-rose-200"
                : "border-white/15 bg-[#161624] text-[#f6f6fb]"
          }`}
        >
          {snapshot.status === "ad_holding" ? (
            <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
          ) : (
            <Radio className="h-3.5 w-3.5 text-[var(--accent-energy)]" />
          )}
          <span>{snapshot.statusMessage}</span>
        </div>
      </div>

      {providerMode === "spotify" && (
        <div
          data-testid="spotify-dip-notice"
          className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 font-mono text-xs text-emerald-100"
        >
          Spotify Premium (PKCE + Web Playback SDK): single-player only, so
          transitions use <strong>dip</strong> (fade through silence) instead of
          dual-deck overlap.
        </div>
      )}

      <section
        data-testid="console-mood-stage"
        data-mood={activeMood.id}
        data-visual-variant={activeMood.visualVariant}
        className="mt-6 rounded-3xl border border-white/12 p-6 transition-colors duration-500 sm:p-8"
        style={{
          background: activeMood.panelBg,
          borderColor: activeMood.cardBorder,
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#b8b8cc]">
              {activeMood.ornamentLabel} · Lane: {activeLane} · {setName}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#f6f6fb] sm:text-4xl">
              {liveTrack.title}
            </h1>
            <p className="mt-1 text-base text-[#b8b8cc]">
              {liveTrack.artist} · {liveTrack.bpm} BPM · Key{" "}
              {liveTrack.camelotKey}
            </p>
            {dedication && (
              <div
                data-testid="dedication-card"
                className="mt-3 inline-flex items-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-1.5 text-xs font-semibold text-rose-100"
              >
                <Heart className="h-3.5 w-3.5 text-rose-400" />
                Dedicated to {dedication.to}
              </div>
            )}
            <p className="mt-2 max-w-2xl text-xs text-[#8a8aa3]">
              Vibe: {activeVibe}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {snapshot.status === "playing" && (
              <span className="rounded-full border border-[var(--accent-energy)]/40 bg-[var(--accent-energy)]/10 px-3 py-1 font-mono text-xs font-semibold text-[#f6f6fb]">
                Blend in {secondsUntilBlend}s
              </span>
            )}
            <span className="rounded-full border border-amber-400/40 bg-amber-500/10 px-3 py-1 font-mono text-xs text-amber-200">
              Hook {liveTrack.hook.startSec}s–{liveTrack.hook.endSec}s ·{" "}
              {liveTrack.hook.status} ({liveTrack.hook.source})
            </span>
            <Link
              href={`/studio?trackId=${encodeURIComponent(
                liveTrack.id.startsWith("demo-")
                  ? `track-${liveTrack.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
                  : liveTrack.id
              )}`}
              data-testid="fix-hook-btn"
              className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-xs text-[#f6f6fb] transition-transform duration-150 hover:scale-[1.03]"
            >
              Fix this hook
            </Link>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs text-[#b8b8cc]">
              Energy {liveTrack.energy}/10
            </span>
          </div>
        </div>

        {/* Live YouTube Music & Crowd Review Strip for Selected Song + Mood */}
        {(trackReviews || liveTrack.moodReview) && (
          <div
            data-testid="yt-reviews-strip"
            className="mt-4 rounded-2xl border border-white/10 bg-black/30 px-4 py-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--accent-energy)]">
                <MessageSquareQuote className="h-3.5 w-3.5" />
                YouTube Music &amp; Reviews ({activeMood.label})
              </span>
              <span className="font-mono text-[11px] text-[#d4d4e4]">
                {trackReviews?.moodVerdict ?? liveTrack.moodReview}
              </span>
            </div>
            {trackReviews && trackReviews.comments.length > 0 && (
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {trackReviews.comments.map((c, idx) => (
                  <p
                    key={`${c.author}-${idx}`}
                    className="truncate rounded-xl border border-white/8 bg-white/5 px-3 py-1.5 text-xs text-[#b8b8cc]"
                  >
                    <span className="font-semibold text-[#f6f6fb]">{c.author}:</span>{" "}
                    &ldquo;{c.text}&rdquo;
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        {/* NAUX-style Mood, Language, Era & Room Energy Switcher Strip (syncs playlist & Auto-Cut immediately) */}
        <div className="mt-4 space-y-2.5 border-y border-white/10 py-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#8a8aa3]">
              Mood / Function:
            </span>
            {ALL_MOOD_THEMES.slice(0, 8).map((m) => (
              <button
                key={m.id}
                type="button"
                data-testid={`console-mood-${m.id}`}
                onClick={() => {
                  const composedPrompt = `${m.prompt} · Era: ${selectedEra} · Energy: ${m.energyBand}`;
                  setActiveMood(m);
                  setActiveLane(m.lane);
                  setActiveVibe(composedPrompt);
                  setEnergyBand(m.energyBand);
                  setEnergyCurve([...m.defaultCurve]);
                  void runAgentRequest({
                    mode: snapshot.status === "idle" ? "plan" : "replan",
                    prompt: composedPrompt,
                    laneOverride: m.lane,
                    moodOverride: m,
                    energyBandOverride: m.energyBand,
                    curveOverride: [...m.defaultCurve],
                    applyToPlaylistNow: true,
                  });
                }}
                className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold uppercase transition-colors ${
                  activeMood.id === m.id
                    ? "border-transparent text-[#07070b]"
                    : "border-white/12 bg-black/30 text-[#d4d4e4] hover:border-white/30"
                }`}
                style={
                  activeMood.id === m.id
                    ? { backgroundColor: m.accent }
                    : undefined
                }
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#8a8aa3]">
              Languages:
            </span>
            {LANGUAGE_OPTIONS.map((l) => {
              const selected = activeLangs.includes(l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    const next = selected
                      ? activeLangs.filter((x) => x !== l.id)
                      : [...activeLangs, l.id];
                    const nextLangList = next.length > 0 ? next : [l.id];
                    setActiveLangs(nextLangList);
                    const composedPrompt = `${activeMood.prompt} · Languages: ${nextLangList.join(", ")}`;
                    void runAgentRequest({
                      mode: snapshot.status === "idle" ? "plan" : "replan",
                      prompt: composedPrompt,
                      langsOverride: nextLangList,
                      applyToPlaylistNow: true,
                    });
                  }}
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                    selected
                      ? "border-[var(--accent-energy)] bg-[var(--accent-energy)]/20 font-bold text-[#f6f6fb]"
                      : "border-white/10 bg-black/25 text-[#b8b8cc]"
                  }`}
                >
                  {l.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#8a8aa3]">
              Room Energy:
            </span>
            {[
              { id: "chill" as const, label: "Warming Up", curve: [3, 4, 5, 5, 6, 6, 5, 4] },
              { id: "peak" as const, label: "Peak", curve: [6, 7, 8, 9, 10, 10, 9, 8] },
              { id: "bangers" as const, label: "Only Bangers", curve: [9, 9, 10, 10, 10, 9, 10, 10] },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setEnergyBand(preset.id);
                  setEnergyCurve(preset.curve);
                  const composedPrompt = `${activeMood.prompt} · Energy: ${preset.label}`;
                  void runAgentRequest({
                    mode: snapshot.status === "idle" ? "plan" : "replan",
                    prompt: composedPrompt,
                    energyBandOverride: preset.id,
                    curveOverride: preset.curve,
                    applyToPlaylistNow: true,
                  });
                }}
                className={`rounded-full border px-3 py-1 font-mono text-[11px] ${
                  energyBand === preset.id
                    ? "border-[var(--accent-energy)] bg-[var(--accent-energy)]/20 font-bold text-[#f6f6fb]"
                    : "border-white/10 bg-white/5 text-[#b8b8cc] hover:border-[var(--accent-energy)] hover:text-[#f6f6fb]"
                }`}
              >
                {preset.label}
              </button>
            ))}

            <span className="ml-2 font-mono text-[10px] uppercase tracking-widest text-[#8a8aa3]">
              Era:
            </span>
            {(
              [
                { id: "all", label: "All Eras" },
                { id: "latest", label: "Latest" },
                { id: "retro", label: "90s Retro" },
                { id: "aunty-safe", label: "Aunty-Safe" },
              ] as const
            ).map((eraOpt) => (
              <button
                key={eraOpt.id}
                type="button"
                onClick={() => {
                  setSelectedEra(eraOpt.id);
                  const composedPrompt = `${activeMood.prompt} · Crowd: ${eraOpt.label}`;
                  void runAgentRequest({
                    mode: snapshot.status === "idle" ? "plan" : "replan",
                    prompt: composedPrompt,
                    eraOverride: eraOpt.id,
                    applyToPlaylistNow: true,
                  });
                }}
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                  selectedEra === eraOpt.id
                    ? "border-[var(--accent-energy)] bg-[var(--accent-energy)]/20 font-bold text-[#f6f6fb]"
                    : "border-white/10 bg-black/25 text-[#b8b8cc]"
                }`}
              >
                {eraOpt.label}
              </button>
            ))}
          </div>

          {aiStatusBanner && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p
                data-testid="ai-status-banner"
                className="font-mono text-[11px] text-[var(--accent-energy)]"
              >
                ✓ {aiStatusBanner}
              </p>
              {(snapshot.status === "playing" || snapshot.status === "ad_holding") &&
                snapshot.cueReady &&
                cueTrack && (
                  <button
                    type="button"
                    onClick={() => void engineRef.current?.blendNow()}
                    className="rounded-full border border-[var(--accent-energy)]/40 bg-[var(--accent-energy)]/15 px-3 py-0.5 font-mono text-[10px] font-bold text-[#f6f6fb] hover:bg-[var(--accent-energy)]/25"
                  >
                    Blend to {cueTrack.title} now →
                  </button>
                )}
            </div>
          )}
        </div>

        {/* Hero Stage: Icon artwork, spinning vinyl, BPM pulse, clickable play/pause & scrubbable waveform */}
        <div className="mt-6">
          <HeroStage
            liveTrack={liveTrack}
            cueTrack={cueTrack}
            isPlaying={
              snapshot.status === "playing" ||
              snapshot.status === "blending" ||
              snapshot.status === "ad_holding"
            }
            isBlending={snapshot.status === "blending"}
            liveTimeSec={snapshot.liveTimeSec}
            fireCount={fireCount}
            theme={activeMood}
            onFire={() => {
              setFireCount((c) => c + 1);
              sendTelemetry("fire", liveTrack.id, snapshot.liveTimeSec);
            }}
            onTogglePlay={() => void handleStartOrToggle()}
            onSeekSec={(sec) => void engineRef.current?.seekLiveTo(sec)}
          />
        </div>

        {/* Dual Icon & Animated Turntable Decks (No video in mixer showcase; pure artwork + equalizers) */}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {(["A", "B"] as const).map((deck) => {
            const isLive = snapshot.liveDeck === deck;
            const deckTrack = isLive ? liveTrack : cueTrack;
            const vol = deck === "A" ? deckAVol : deckBVol;
            const deckSpinning =
              vol > 0.05 &&
              (snapshot.status === "playing" ||
                snapshot.status === "blending" ||
                snapshot.status === "ad_holding");

            return (
              <div
                key={deck}
                data-testid={`deck-card-${deck}`}
                className={`rounded-2xl border p-4 transition-colors ${
                  isLive
                    ? "border-[var(--accent-energy)]"
                    : "border-white/10"
                }`}
                style={{
                  background: isLive ? activeMood.panelSurface : activeMood.cardBg,
                  borderColor: isLive ? activeMood.accent : activeMood.cardBorder,
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Disc3
                      className={`h-4 w-4 ${
                        isLive
                          ? "text-[var(--accent-energy)]"
                          : "text-[#8a8aa3]"
                      }`}
                    />
                    <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[#f6f6fb]">
                      Deck {deck}
                    </span>
                    <span
                      data-testid={`deck-role-${deck}`}
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                        isLive
                          ? "bg-[var(--accent-energy)] text-[#07070b]"
                          : "bg-white/10 text-[#b8b8cc]"
                      }`}
                    >
                      {isLive
                        ? "LIVE"
                        : snapshot.cueReady
                          ? "CUE READY"
                          : "CUE"}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-[#b8b8cc]">
                    {Math.round(vol * 100)}%
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-4">
                  <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                    {isLive && deckSpinning && (
                      <div
                        aria-hidden="true"
                        className="animate-bpm-pulse pointer-events-none absolute -inset-1.5 rounded-full border will-change-transform"
                        style={{ borderColor: activeMood.secondaryAccent }}
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className={`animate-vinyl-spin absolute inset-0 rounded-full border border-white/15 bg-[#090910] ${
                        deckSpinning ? "" : "opacity-50"
                      }`}
                      style={{
                        animationPlayState: deckSpinning ? "running" : "paused",
                        borderColor: isLive ? `${activeMood.accent}77` : undefined,
                      }}
                    />
                    {deckTrack ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`https://i.ytimg.com/vi/${deckTrack.ytId}/hqdefault.jpg`}
                        alt={deckTrack.title}
                        className="relative z-10 h-14 w-14 rounded-full border border-white/25 object-cover shadow-lg"
                      />
                    ) : (
                      <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-[#12121d]">
                        <Disc3 className="h-6 w-6 text-[#8a8aa3]" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#f6f6fb]">
                      {deckTrack ? deckTrack.title : "Waiting for track"}
                    </p>
                    <p className="truncate text-xs text-[#b8b8cc]">
                      {deckTrack
                        ? `${deckTrack.artist} · ${deckTrack.bpm} BPM · ${deckTrack.camelotKey}`
                        : "Cueing next track..."}
                    </p>
                    <div
                      aria-hidden="true"
                      className="mt-2.5 flex h-5 items-end gap-1"
                    >
                      {[0.4, 0.85, 0.55, 0.95, 0.7, 0.5, 0.88, 0.6, 0.76, 0.45].map((h, i) => (
                        <span
                          key={i}
                          className={`w-1.5 origin-bottom rounded-full will-change-transform ${
                            deckSpinning ? "animate-eq-bar" : "opacity-30"
                          }`}
                          style={{
                            height: "100%",
                            animationDelay: `${i * 0.08}s`,
                            backgroundColor:
                              i % 2 === 1 ? activeMood.secondaryAccent : "var(--accent-energy)",
                            transform: deckSpinning
                              ? undefined
                              : `scaleY(${Math.max(0.2, h * vol)})`,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full origin-left rounded-full bg-[var(--accent-energy)] will-change-transform"
                    style={{ transform: `scaleX(${vol})` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Pro DJ Crossfader & Automatic Mood-Matched Cut Strip */}
        <div className="mt-5 grid gap-4 rounded-2xl border border-white/10 bg-[#0b0b12] p-4 sm:grid-cols-2 sm:items-center">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[11px] text-[#b8b8cc]">
              <span>DECK {snapshot.liveDeck} (LIVE)</span>
              <span className="text-[var(--accent-energy)]">
                CROSSFADER · {Math.round(snapshot.crossfader * 100)}%
              </span>
              <span>DECK {snapshot.cueDeck} (CUE)</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(snapshot.crossfader * 100)}
              disabled={!providerReady || snapshot.status === "idle"}
              onChange={(e) =>
                void engineRef.current?.setManualCrossfade(
                  Number(e.target.value) / 100
                )
              }
              aria-label="DJ Crossfader"
              className="w-full accent-[var(--accent-energy)]"
            />
          </div>

          <div
            data-testid="auto-cut-badge"
            className="flex items-center justify-end gap-2 text-right"
          >
            <div className="rounded-2xl border border-[var(--accent-energy)]/30 bg-[var(--accent-energy)]/10 px-3.5 py-2">
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#f6f6fb]">
                <Sliders className="h-3.5 w-3.5 text-[var(--accent-energy)]" />
                {autoPolicy.badgeText}
              </p>
              <p className="font-mono text-[10px] text-[#b8b8cc]">
                {autoPolicy.reason}
              </p>
            </div>
          </div>
        </div>

        {/* Transport Controls (Auto-Cut & Auto-Blend active) */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="previous-btn"
              onClick={() => {
                sendTelemetry("replay", liveTrack.id, snapshot.liveTimeSec);
                void engineRef.current?.previous();
              }}
              disabled={!providerReady}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#f6f6fb] transition-transform duration-150 hover:scale-105 disabled:opacity-40"
              aria-label="Previous track"
            >
              <Rewind className="h-4 w-4" />
            </button>

            <button
              type="button"
              data-testid="play-toggle-btn"
              onClick={() => void handleStartOrToggle()}
              disabled={!providerReady}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-energy)] px-6 py-3 font-display text-sm font-bold text-[#07070b] transition-transform duration-150 hover:scale-[1.03] disabled:opacity-40"
            >
              {snapshot.status === "playing" ||
              snapshot.status === "blending" ||
              snapshot.status === "ad_holding" ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pause Set
                </>
              ) : snapshot.status === "paused" ? (
                <>
                  <Play className="h-4 w-4" />
                  Resume
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  {providerReady ? (demoMode ? "Start Demo Set" : "Play Set") : "Loading Players..."}
                </>
              )}
            </button>

            <button
              type="button"
              data-testid="skip-btn"
              onClick={() => {
                triggerHaptic(18);
                sendTelemetry("skip", liveTrack.id, snapshot.liveTimeSec);
                void engineRef.current?.skipNow();
              }}
              disabled={!providerReady || snapshot.status === "idle"}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#f6f6fb] transition-transform duration-150 hover:scale-[1.03] disabled:opacity-40"
            >
              <FastForward className="h-4 w-4" />
              Skip / Blend Now
            </button>

            <button
              type="button"
              data-testid="pro-blend-now-btn"
              onClick={() => {
                triggerHaptic(20);
                void engineRef.current?.blendNow();
              }}
              disabled={!providerReady || snapshot.status === "idle" || !snapshot.cueReady}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-energy)]/50 bg-[var(--accent-energy)]/15 px-3.5 py-2 font-mono text-xs font-semibold text-[#f6f6fb] transition-transform duration-150 hover:scale-[1.03] disabled:opacity-40"
            >
              {snapshot.overlapSec}s Pro Blend Now
            </button>
          </div>

          <p className="font-mono text-[11px] text-[#8a8aa3]">
            Auto-Cut active · Mode: {activeMood.label} · {snapshot.transitionType} ({snapshot.overlapSec}s)
          </p>
        </div>
      </section>

      {/* DJ Agent + Energy Director */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <DjAgentPanel
          setName={setName}
          streamedSteps={streamedSteps}
          busy={agentBusy}
          onSendCommand={(cmd) =>
            void runAgentRequest({
              mode: snapshot.status === "idle" ? "plan" : "replan",
              prompt: cmd,
            })
          }
        />
        <EnergyDirector
          curve={energyCurve}
          busy={agentBusy}
          onChangeCurve={(next) => setEnergyCurve(next)}
          onPeakNow={() => {
            const peaked = [...energyCurve];
            peaked[0] = 9;
            peaked[1] = 10;
            peaked[2] = 10;
            setEnergyCurve(peaked);
            void runAgentRequest({
              mode: snapshot.status === "idle" ? "plan" : "replan",
              prompt: "Peak now! Ramp energy over the next 3 tracks",
              curveOverride: peaked,
              peakNow: true,
            });
          }}
        />
      </div>

      {/* Queue + Diagnostics */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <SortableQueue
          tracks={tracks}
          currentIndex={snapshot.currentIndex}
          cueIndex={snapshot.cueIndex}
          loading={agentBusy}
          onPlayTrackAt={(idx) => void engineRef.current?.playTrackAt(idx)}
          onCueNextAt={async (idx) => {
            if (!engineRef.current) return;
            const nextQueue = await engineRef.current.cueTrackNext(idx);
            setTracks(nextQueue);
          }}
          onReorderTail={(newTail) => {
            const headEnd =
              snapshot.cueIndex !== null &&
              snapshot.cueIndex === snapshot.currentIndex + 1
                ? snapshot.cueIndex + 1
                : snapshot.currentIndex + 1;
            const updated =
              engineRef.current && engineRef.current.getQueue().length > 0
                ? engineRef.current.updateTail(newTail)
                : [...tracks.slice(0, headEnd), ...newTail];
            setTracks(updated);
          }}
          onRemoveTailAt={(tailIdx) => {
            const headEnd =
              snapshot.cueIndex !== null &&
              snapshot.cueIndex === snapshot.currentIndex + 1
                ? snapshot.cueIndex + 1
                : snapshot.currentIndex + 1;
            const currentTail = tracks.slice(headEnd);
            const nextTail = currentTail.filter((_, idx) => idx !== tailIdx);
            const updated =
              engineRef.current && engineRef.current.getQueue().length > 0
                ? engineRef.current.updateTail(nextTail)
                : [...tracks.slice(0, headEnd), ...nextTail];
            setTracks(updated);
          }}
        />

        <section
          className="rounded-3xl border border-white/10 p-6 transition-colors duration-500"
          style={{
            background: activeMood.panelBg,
            borderColor: activeMood.cardBorder,
          }}
        >
          <h2 className="font-display text-lg font-bold text-[#f6f6fb]">
            Engine Telemetry Log
          </h2>
          <ul
            data-testid="engine-logs"
            className="mt-4 max-h-60 space-y-1.5 overflow-y-auto font-mono text-xs text-[#b8b8cc]"
          >
            {snapshot.logs.length === 0 ? (
              <li className="text-[#8a8aa3]">Waiting for set start...</li>
            ) : (
              snapshot.logs.map((entry, idx) => (
                <li key={`${idx}-${entry}`} className="border-b border-white/5 pb-1">
                  {entry}
                </li>
              ))
            )}
          </ul>
        </section>
      </div>

      <CrowdHostPanel
        setSlug={setSlug}
        lane={activeLane}
        moodId={activeMood.id}
        lanOrigin={lanOrigin}
        onSyncCrowdCounts={handleSyncCrowdCounts}
        onOpenRecap={handleOpenRecap}
        onApproveRequest={handleApproveCrowdRequest}
      />

      <DevPanel
        snapshot={snapshot}
        queueLength={tracks.length}
        bpm={liveTrack.bpm}
        onOverrideTransition={(type) => engineRef.current?.setTransitionType(type)}
        onToggleFullSong={(enabled) => engineRef.current?.setPlayFullSong(enabled)}
      />

      {/* Audio Engine Compliance Bridge: keeps official YouTube audio sync active (>= 200x113) below fold */}
      <section
        aria-label="YouTube Audio Engine Sync"
        className="mt-6 rounded-2xl border border-white/5 bg-[#07070b] px-4 py-3"
      >
        <p className="font-mono text-[10px] uppercase tracking-widest text-[#8a8aa3]">
          Audio Engine Output Sync (Deck A &amp; B)
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <div className="overflow-hidden rounded-lg border border-white/10 bg-black">
            <div
              ref={deckARef}
              data-testid="yt-container-A"
              className="h-[113px] w-[200px] min-h-[113px] min-w-[200px]"
            />
          </div>
          <div className="overflow-hidden rounded-lg border border-white/10 bg-black">
            <div
              ref={deckBRef}
              data-testid="yt-container-B"
              className="h-[113px] w-[200px] min-h-[113px] min-w-[200px]"
            />
          </div>
        </div>
      </section>

      <RecapCardModal
        open={recapOpen}
        onClose={() => setRecapOpen(false)}
        setName={setName}
        lane={activeLane}
        tracks={tracks}
        playedCount={snapshot.currentIndex + 1}
        fireCount={fireCount}
        peakTimeLabel={peakTimeLabel}
      />

      {/* Dedicated Mobile (< 700px) Thumb Transport Dock */}
      <div
        data-testid="mobile-transport-dock"
        className="fixed bottom-3 left-3 right-3 z-40 flex items-center justify-between gap-2 rounded-2xl border border-white/15 px-3 py-2.5 shadow-2xl backdrop-blur-xl min-[701px]:hidden"
        style={{
          background: activeMood.panelBg,
          borderColor: activeMood.cardBorder,
        }}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-[#f6f6fb]">
            {liveTrack.title}
          </p>
          <p className="truncate font-mono text-[10px] text-[#b8b8cc]">
            {liveTrack.artist}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            triggerHaptic(22);
            setFireCount((c) => c + 1);
            sendTelemetry("fire", liveTrack.id, snapshot.liveTimeSec);
          }}
          aria-label="Tap fire"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-amber-400/40 bg-amber-500/15 text-amber-300"
        >
          <Flame className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => void handleStartOrToggle()}
          disabled={!providerReady}
          aria-label="Play or pause"
          className="inline-flex h-9 items-center gap-1 rounded-full bg-[var(--accent-energy)] px-3.5 text-xs font-bold text-[#07070b]"
        >
          {snapshot.status === "playing" ? (
            <Pause className="h-3.5 w-3.5" />
          ) : (
            <Play className="h-3.5 w-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={() => void engineRef.current?.skipNow()}
          disabled={!providerReady || snapshot.status === "idle"}
          aria-label="Skip track"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#f6f6fb] disabled:opacity-40"
        >
          <FastForward className="h-4 w-4" />
        </button>
      </div>
      </div>
    </main>
  );
}
