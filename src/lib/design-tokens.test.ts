import { describe, expect, it } from "vitest";
import { getEnergyAccent } from "./design-tokens";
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
