import type { TransitionType } from "@/lib/player/types";
import type { CutMode } from "@/lib/transition-math";

export interface AutoCutPolicy {
  readonly cutMode: CutMode;
  readonly transitionType: TransitionType;
  readonly overlapSec: number;
  readonly label: string;
  readonly badgeText: string;
  readonly reason: string;
}

export interface AutoCutParams {
  readonly moodId?: string;
  readonly lane?: string;
  readonly energyBand?: "chill" | "build" | "peak" | "bangers";
  readonly trackEnergy?: number;
}

/**
 * Automatically selects Pro DJ hook cut length, crossfade curve, and overlap duration
 * based on the active room mood, energy band, and current track intensity.
 * Eliminates manual cut prompting from the user flow.
 */
export function resolveAutoCutPolicy(params: AutoCutParams): AutoCutPolicy {
  const mood = (params.moodId ?? params.lane ?? "").toLowerCase();
  const band = params.energyBand ?? "peak";
  const energy = params.trackEnergy ?? 8;

  if (
    band === "chill" ||
    mood.includes("chill") ||
    mood.includes("dinner") ||
    mood.includes("sufi") ||
    mood.includes("romantic") ||
    mood.includes("melody") ||
    mood.includes("love") ||
    energy <= 5
  ) {
    return {
      cutMode: "standard",
      transitionType: "pro-blend",
      overlapSec: 10,
      label: "Melodic Phrase (~66s · 32 bars)",
      badgeText: "Auto-Cut · 32-Bar Melodic Best Part · Pro Blend 10s",
      reason: "Plays full chorus & verse flow smoothly before 10s harmonic blend",
    };
  }

  if (
    band === "bangers" ||
    mood.includes("baraat") ||
    mood.includes("garba") ||
    mood.includes("house-party") ||
    mood.includes("gym") ||
    mood.includes("edm") ||
    mood.includes("kuthu") ||
    energy >= 9
  ) {
    const useDropSwap = mood.includes("baraat") || mood.includes("garba") || mood.includes("edm");
    return {
      cutMode: "tight",
      transitionType: useDropSwap ? "drop-swap" : "pro-blend",
      overlapSec: 7,
      label: "Drop-Aligned (~40s · 16–20 bars)",
      badgeText: `Auto-Cut · Best Drop Phrase · ${useDropSwap ? "Drop Swap 7s" : "Pro Blend 7s"}`,
      reason: "Locks onto each track's peak drop/chorus for high-energy bar mixing",
    };
  }

  if (mood.includes("mehendi") || mood.includes("after-party") || mood.includes("cocktail") || band === "build") {
    return {
      cutMode: "club",
      transitionType: "pro-blend",
      overlapSec: 8,
      label: "Phrase-Aligned (~52s · 24 bars)",
      badgeText: "Auto-Cut · 24-Bar Chorus Phrase · Pro Blend 8s",
      reason: "Full chorus hook phrasing synced to BPM before seamless 8s blend",
    };
  }

  return {
    cutMode: "club",
    transitionType: "pro-blend",
    overlapSec: 8,
    label: "Club Phrase (~52s · 24 bars)",
    badgeText: "Auto-Cut · 24-Bar Peak Chorus · Pro Blend 8s",
    reason: "Pro DJ 24-bar peak section cut with 8s equal-power crossfade",
  };
}
