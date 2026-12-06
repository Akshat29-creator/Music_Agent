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
      overlapSec: 9,
      label: "Melodic Hook (~45s)",
      badgeText: "Auto-Cut · Melodic (~45s) · Pro Blend 9s",
      reason: "Full melodic vocal hooks with slow 9s seamless blend",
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
      overlapSec: 6,
      label: "Drop-Aligned (~24s)",
      badgeText: `Auto-Cut · Drop-Aligned (~24s) · ${useDropSwap ? "Drop Swap 6s" : "Pro Blend 6s"}`,
      reason: "High-tempo drop-to-drop bar-aligned cuts keep the dance floor peaking",
    };
  }

  if (mood.includes("mehendi") || mood.includes("after-party") || mood.includes("cocktail") || band === "build") {
    return {
      cutMode: "club",
      transitionType: "pro-blend",
      overlapSec: 8,
      label: "Smooth Phrase (~32s)",
      badgeText: "Auto-Cut · Phrase-Aligned (~32s) · Pro Blend 8s",
      reason: "Balanced 32s bar-aligned vocal chorus with 8s harmonic glide",
    };
  }

  return {
    cutMode: "club",
    transitionType: "pro-blend",
    overlapSec: 8,
    label: "Club Phrase (~32s)",
    badgeText: "Auto-Cut · Club Phrase (~32s) · Pro Blend 8s",
    reason: "Club standard 32s peak phrase cut with 8s Pro Blend",
  };
}
