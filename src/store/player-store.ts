import { create } from "zustand";
import type { EngineSnapshot } from "@/lib/player/transition-engine";
import type { DemoTrack } from "@/lib/player/types";
import { DEMO_TRACKS } from "@/lib/player/demo-tracks";

export interface DedicationCardData {
  readonly to: string;
  readonly message?: string;
}

interface PlayerStoreState {
  readonly setName: string;
  readonly tracks: readonly DemoTrack[];
  readonly snapshot: EngineSnapshot;
  readonly energyCurve: number[];
  readonly excludedArtists: string[];
  readonly dedication: DedicationCardData | null;
  setSnapshot: (snapshot: EngineSnapshot) => void;
  setTracks: (tracks: readonly DemoTrack[]) => void;
  setEnergyCurve: (curve: number[]) => void;
  setMeta: (meta: {
    setName?: string;
    excludedArtists?: string[];
    dedication?: DedicationCardData | null;
  }) => void;
}

const INITIAL_SNAPSHOT: EngineSnapshot = {
  status: "idle",
  statusMessage: "Ready to start the aux",
  liveDeck: "A",
  cueDeck: "B",
  currentIndex: 0,
  cueIndex: null,
  liveVolume: 1,
  cueVolume: 0,
  liveTimeSec: 0,
  cueReady: false,
  transitionType: "pro-blend",
  cutMode: "club",
  overlapSec: 8,
  playFullSong: false,
  crossfader: 0,
  logs: [],
};

export const usePlayerStore = create<PlayerStoreState>((set) => ({
  setName: "CueClub Opening Mix",
  tracks: DEMO_TRACKS,
  snapshot: INITIAL_SNAPSHOT,
  energyCurve: [4, 5, 6, 8, 9, 10, 8, 6],
  excludedArtists: [],
  dedication: null,
  setSnapshot: (snapshot) => set({ snapshot }),
  setTracks: (tracks) => set({ tracks }),
  setEnergyCurve: (energyCurve) => set({ energyCurve }),
  setMeta: (meta) =>
    set((prev) => ({
      setName: meta.setName ?? prev.setName,
      excludedArtists: meta.excludedArtists ?? prev.excludedArtists,
      dedication:
        meta.dedication !== undefined ? meta.dedication : prev.dedication,
    })),
}));
