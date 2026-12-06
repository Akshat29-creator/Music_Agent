/**
 * Equal-power and Pro Club DJ crossfade math for dual-deck transitions.
 * Never use linear fades: shaped trigonometric / S-curves preserve perceived loudness
 * without muddy midrange clash.
 */
export interface EqualPowerGains {
  readonly outGain: number;
  readonly inGain: number;
}

export type CutMode = "tight" | "club" | "standard" | "full";

export function clampUnit(t: number): number {
  if (!Number.isFinite(t)) return 0;
  return Math.min(1, Math.max(0, t));
}

export function computeEqualPowerGains(progress: number): EqualPowerGains {
  const t = clampUnit(progress);
  const angle = (t * Math.PI) / 2;
  return {
    outGain: Math.cos(angle),
    inGain: Math.sin(angle),
  };
}

/**
 * Pro Club S-curve blend:
 * - 0.00..0.35: incoming glides gently underneath (0 -> 0.42), outgoing holds (1.0 -> 0.85)
 * - 0.35..0.65: smooth bass-swap crossover (out: 0.85 -> 0.34, in: 0.42 -> 0.88)
 * - 0.65..1.00: incoming locks to full (0.88 -> 1.0), outgoing tails off cleanly (0.34 -> 0)
 */
export function computeProBlendGains(progress: number): EqualPowerGains {
  const t = clampUnit(progress);
  if (t <= 0.35) {
    const p = t / 0.35;
    const ease = 0.5 - 0.5 * Math.cos(p * Math.PI);
    return {
      outGain: 1 - 0.15 * ease,
      inGain: 0.42 * ease,
    };
  }
  if (t <= 0.65) {
    const p = (t - 0.35) / 0.3;
    const ease = 0.5 - 0.5 * Math.cos(p * Math.PI);
    return {
      outGain: 0.85 - 0.51 * ease,
      inGain: 0.42 + 0.46 * ease,
    };
  }
  const p = (t - 0.65) / 0.35;
  const ease = 0.5 - 0.5 * Math.cos(p * Math.PI);
  return {
    outGain: 0.34 * (1 - ease),
    inGain: 0.88 + 0.12 * ease,
  };
}

/**
 * Drop-Swap transition: teases incoming intro lightly, then punches across at the drop.
 */
export function computeDropSwapGains(progress: number): EqualPowerGains {
  const t = clampUnit(progress);
  if (t < 0.55) {
    const p = t / 0.55;
    return {
      outGain: 1 - 0.18 * p,
      inGain: 0.32 * Math.sin((p * Math.PI) / 2),
    };
  }
  const p = (t - 0.55) / 0.45;
  const angle = (p * Math.PI) / 2;
  return {
    outGain: 0.82 * Math.cos(angle),
    inGain: 0.32 + 0.68 * Math.sin(angle),
  };
}

/**
 * Dip transition: fades outgoing deck to 0 in first half, incoming deck from 0 to 1 in second half.
 * Used by single-player providers like Spotify.
 */
export function computeDipGains(progress: number): EqualPowerGains {
  const t = clampUnit(progress);
  if (t < 0.5) {
    const outProgress = t * 2;
    return {
      outGain: Math.cos((outProgress * Math.PI) / 2),
      inGain: 0,
    };
  }
  const inProgress = (t - 0.5) * 2;
  return {
    outGain: 0,
    inGain: Math.sin((inProgress * Math.PI) / 2),
  };
}

/**
 * Snaps a hook window to 4-bar / 8-bar Pro DJ phrase boundaries (38s-68s by mood)
 * so every song plays its complete chorus/drop organically before mixing out.
 */
export function computeBarAlignedCutWindow(params: {
  hookStart: number;
  hookEnd: number;
  bpm: number;
  cutMode: CutMode;
  durationSec: number;
}): { startSec: number; endSec: number } {
  if (params.cutMode === "full") {
    return {
      startSec: params.hookStart,
      endSec: Math.max(params.hookStart + 12, params.durationSec - 8),
    };
  }

  const barSec = params.bpm > 0 ? (60 / params.bpm) * 4 : 2;
  const maxSafeEnd = Math.max(params.hookStart + 18, params.durationSec - 4);
  const availableSpan = Math.max(18, maxSafeEnd - params.hookStart);

  // Target true musical phrase spans instead of choppy short snippets:
  // tight -> ~40s (16-20 bars), club -> ~52s (24-28 bars), standard -> ~66s (32+ bars)
  const targetLen =
    params.cutMode === "tight" ? 40 : params.cutMode === "club" ? 52 : 66;
  const desiredEnd = Math.min(
    maxSafeEnd,
    Math.max(params.hookStart + Math.min(availableSpan, targetLen), params.hookEnd)
  );
  // Clamp to natural target span unless explicitly shorter track
  const balancedEnd =
    params.cutMode === "tight"
      ? Math.min(maxSafeEnd, params.hookStart + targetLen)
      : Math.min(desiredEnd, params.hookStart + targetLen + 8);

  // Snap to whole 4-bar musical phrases relative to hookStart for clean beat mixing
  const rawBars = Math.max(4, Math.round((balancedEnd - params.hookStart) / barSec));
  const phraseBars = Math.max(4, Math.round(rawBars / 4) * 4 || rawBars);
  const alignedEnd = Math.min(
    maxSafeEnd,
    Number((params.hookStart + phraseBars * barSec).toFixed(1))
  );

  return {
    startSec: params.hookStart,
    endSec: Math.max(params.hookStart + Math.min(availableSpan, 24), alignedEnd),
  };
}
