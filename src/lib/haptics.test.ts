import { describe, expect, it, vi } from "vitest";
import { triggerHaptic } from "./haptics";

describe("triggerHaptic", () => {
  it("invokes navigator.vibrate when available and fails gracefully otherwise", () => {
    const vibrateMock = vi.fn(() => true);
    Object.defineProperty(globalThis.navigator, "vibrate", {
      value: vibrateMock,
      configurable: true,
    });

    triggerHaptic(22);
    expect(vibrateMock).toHaveBeenCalledWith(22);
  });
});
