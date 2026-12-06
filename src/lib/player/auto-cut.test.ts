import { describe, expect, it } from "vitest";
import { resolveAutoCutPolicy } from "./auto-cut";

describe("resolveAutoCutPolicy (automatic DJ cut & blend by mood)", () => {
  it("picks tight drop-aligned drop-swap cuts for Baraat & Bangers", () => {
    const baraat = resolveAutoCutPolicy({ moodId: "baraat", energyBand: "bangers" });
    expect(baraat.cutMode).toBe("tight");
    expect(baraat.transitionType).toBe("drop-swap");
    expect(baraat.overlapSec).toBe(7);

    const bangers = resolveAutoCutPolicy({ moodId: "house-party", energyBand: "bangers" });
    expect(bangers.cutMode).toBe("tight");
  });

  it("picks lush 32-bar melodic standard cuts with slow 10s blend for chill moods", () => {
    const chill = resolveAutoCutPolicy({ moodId: "chill-dinner", energyBand: "chill" });
    expect(chill.cutMode).toBe("standard");
    expect(chill.transitionType).toBe("pro-blend");
    expect(chill.overlapSec).toBe(10);
  });

  it("picks phrase-aligned 32s pro-blend cuts for Mehendi, Cocktail & Sangeet", () => {
    const sangeet = resolveAutoCutPolicy({ moodId: "sangeet", energyBand: "peak" });
    expect(sangeet.cutMode).toBe("club");
    expect(sangeet.transitionType).toBe("pro-blend");
    expect(sangeet.overlapSec).toBe(8);
  });
});
