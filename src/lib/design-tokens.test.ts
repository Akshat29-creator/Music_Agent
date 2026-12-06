import { describe, expect, it } from "vitest";
import { getEnergyAccent } from "./design-tokens";
import { ALL_MOOD_THEMES } from "./themes/mood-themes";
import { VIBE_CHIPS, VibeChipSchema } from "./vibes";

describe("getEnergyAccent", () => {
  it("maps energy levels 1..10 to valid phases", () => {
    expect(getEnergyAccent(1).label).toBe("warm-up");
    expect(getEnergyAccent(5).label).toBe("build");
    expect(getEnergyAccent(8).label).toBe("high");
    expect(getEnergyAccent(10).label).toBe("peak");
  });

  it("clamps out-of-bounds energy values", () => {
    expect(getEnergyAccent(0).label).toBe("warm-up");
    expect(getEnergyAccent(99).label).toBe("peak");
  });
});

describe("VIBE_CHIPS", () => {
  it("validates all 8 vibe presets against VibeChipSchema", () => {
    expect(VIBE_CHIPS.length).toBe(8);
    for (const chip of VIBE_CHIPS) {
      expect(() => VibeChipSchema.parse(chip)).not.toThrow();
    }
  });
});

describe("ALL_MOOD_THEMES", () => {
  it("gives every mood a distinct visualVariant, surface palette, ornament, and cut strategy", () => {
    expect(ALL_MOOD_THEMES.length).toBe(12);
    const variants = new Set(ALL_MOOD_THEMES.map((m) => m.visualVariant));
    const panels = new Set(ALL_MOOD_THEMES.map((m) => m.panelBg));
    expect(variants.size).toBe(12);
    expect(panels.size).toBe(12);
    for (const theme of ALL_MOOD_THEMES) {
      expect(theme.ornamentLabel.length).toBeGreaterThan(3);
      expect(theme.cutStrategyLabel.length).toBeGreaterThan(8);
      expect(theme.secondaryAccent).toMatch(/^#/);
    }
  });
});
