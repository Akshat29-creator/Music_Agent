import { z } from "zod";

export const EnergyLevelSchema = z.number().int().min(1).max(10);

export interface EnergyAccent {
  readonly label: "warm-up" | "build" | "high" | "peak";
  readonly primary: string;
  readonly glow: string;
  readonly contrastInk: string;
}

export const DESIGN_TOKENS = {
  colors: {
    bg: {
      void: "#07070b",
      surface: "#0e0e16",
      elevated: "#161624",
      glass: "rgba(18, 18, 30, 0.72)",
    },
    text: {
      primary: "#f6f6fb",
      secondary: "#b8b8cc",
      muted: "#8a8aa3",
    },
    border: {
      subtle: "rgba(255, 255, 255, 0.08)",
      active: "rgba(255, 255, 255, 0.2)",
    },
    status: {
      verified: "#10b981",
      unverified: "#f59e0b",
      danger: "#ef4444",
    },
  },
  typeScale: {
    displayHero: "clamp(2.75rem, 7vw, 6.25rem)",
    displaySection: "clamp(1.75rem, 3.5vw, 3rem)",
    title: "1.25rem",
    body: "1rem",
    caption: "0.8125rem",
    mono: "0.75rem",
  },
  radii: {
    sm: "0.5rem",
    md: "0.875rem",
    lg: "1.25rem",
    xl: "1.75rem",
    pill: "9999px",
  },
  spacing: {
    sectionY: "clamp(4rem, 9vw, 7.5rem)",
    containerX: "clamp(1.25rem, 4vw, 3rem)",
    cardPad: "1.5rem",
  },
  easings: {
    clubOut: [0.16, 1, 0.3, 1] as const,
    clubInOut: [0.65, 0, 0.35, 1] as const,
    springSnap: { type: "spring", stiffness: 380, damping: 32 } as const,
  },
  durations: {
    microMs: 160,
    panelMs: 320,
    morphMs: 520,
    heroMs: 900,
  },
} as const;

export function getEnergyAccent(energy: number): EnergyAccent {
  const clamped = Math.min(10, Math.max(1, Math.round(energy)));
  if (clamped <= 3) {
    return {
      label: "warm-up",
      primary: "#818cf8",
      glow: "rgba(129, 140, 248, 0.32)",
      contrastInk: "#07070b",
    };
  }
  if (clamped <= 6) {
    return {
      label: "build",
      primary: "#22d3ee",
      glow: "rgba(34, 211, 238, 0.32)",
      contrastInk: "#07070b",
    };
  }
  if (clamped <= 8) {
    return {
      label: "high",
      primary: "#fbbf24",
      glow: "rgba(251, 191, 36, 0.32)",
      contrastInk: "#07070b",
    };
  }
  return {
    label: "peak",
    primary: "#fb7185",
    glow: "rgba(251, 113, 133, 0.36)",
    contrastInk: "#07070b",
  };
}
