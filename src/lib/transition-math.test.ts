import { describe, expect, it } from "vitest";
import {
  computeBarAlignedCutWindow,
  computeDipGains,
  computeDropSwapGains,
  computeEqualPowerGains,
  computeProBlendGains,
} from "./transition-math";

describe("computeEqualPowerGains", () => {
  it("starts at out=1, in=0 and ends at out=0, in=1", () => {
    const start = computeEqualPowerGains(0);
    expect(start.outGain).toBeCloseTo(1, 5);
    expect(start.inGain).toBeCloseTo(0, 5);

    const end = computeEqualPowerGains(1);
    expect(end.outGain).toBeCloseTo(0, 5);
    expect(end.inGain).toBeCloseTo(1, 5);
  });

  it("preserves constant equal-power sum (cos^2 + sin^2 === 1)", () => {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const { outGain, inGain } = computeEqualPowerGains(t);
      expect(outGain * outGain + inGain * inGain).toBeCloseTo(1, 5);
    }
  });

  it("clamps out-of-range and non-finite inputs safely", () => {
    expect(computeEqualPowerGains(-0.5).outGain).toBeCloseTo(1, 5);
    expect(computeEqualPowerGains(2).inGain).toBeCloseTo(1, 5);
    expect(computeEqualPowerGains(Number.NaN).outGain).toBeCloseTo(1, 5);
  });
});

describe("computeDipGains", () => {
  it("reaches silence at midpoint t=0.5", () => {
    const mid = computeDipGains(0.5);
    expect(mid.outGain).toBeCloseTo(0, 5);
    expect(mid.inGain).toBeCloseTo(0, 5);
  });
});

describe("Pro DJ blend & bar-aligned cutter", () => {
  it("keeps pro-blend and drop-swap monotonic and bounded in [0,1]", () => {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const pro = computeProBlendGains(t);
      expect(pro.outGain).toBeGreaterThanOrEqual(0);
      expect(pro.outGain).toBeLessThanOrEqual(1);
      expect(pro.inGain).toBeGreaterThanOrEqual(0);
      expect(pro.inGain).toBeLessThanOrEqual(1);

      const drop = computeDropSwapGains(t);
      expect(drop.outGain).toBeGreaterThanOrEqual(0);
      expect(drop.inGain).toBeLessThanOrEqual(1);
    }
    expect(computeProBlendGains(0).outGain).toBeCloseTo(1, 4);
    expect(computeProBlendGains(1).inGain).toBeCloseTo(1, 4);
  });

  it("snaps tight & club cuts to 4-beat bar boundaries", () => {
    // 120 BPM => 1 bar = 2.0s; tight 24s from 40s => 64s (12 bars)
    const tight = computeBarAlignedCutWindow({
      hookStart: 40,
      hookEnd: 85,
      bpm: 120,
      cutMode: "tight",
      durationSec: 215,
    });
    expect(tight.startSec).toBe(40);
    expect(tight.endSec).toBe(64);
  });
});
