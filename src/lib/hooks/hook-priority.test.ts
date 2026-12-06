import { describe, expect, it } from "vitest";
import {
  resolveWinningHook,
  SaveManualHookInputSchema,
  type HookRecord,
} from "./hook-priority";

function makeRecord(overrides: Partial<HookRecord>): HookRecord {
  return {
    id: "h-1",
    trackId: "t-1",
    startSec: 45,
    endSec: 90,
    source: "fallback",
    confidence: 0.2,
    status: "unverified",
    version: 1,
    createdAt: "2026-12-06T00:00:00.000Z",
    ...overrides,
  };
}

describe("resolveWinningHook source priority", () => {
  it("prioritizes manual > curated > telemetry > llm_guess > fallback", () => {
    const records: HookRecord[] = [
      makeRecord({ id: "fb", source: "fallback", startSec: 40, endSec: 85 }),
      makeRecord({ id: "llm", source: "llm_guess", startSec: 30, endSec: 75 }),
      makeRecord({
        id: "tel",
        source: "telemetry",
        startSec: 50,
        endSec: 95,
        confidence: 0.8,
        status: "verified",
      }),
      makeRecord({
        id: "cur",
        source: "curated",
        startSec: 55,
        endSec: 100,
        confidence: 0.9,
        status: "verified",
      }),
      makeRecord({
        id: "man",
        source: "manual",
        startSec: 62,
        endSec: 105,
        confidence: 1,
        status: "verified",
      }),
    ];

    expect(resolveWinningHook(records, 200).source).toBe("manual");
    expect(
      resolveWinningHook(
        records.filter((r) => r.source !== "manual"),
        200
      ).source
    ).toBe("curated");
    expect(
      resolveWinningHook(
        records.filter((r) => r.source !== "manual" && r.source !== "curated"),
        200
      ).source
    ).toBe("telemetry");
    expect(
      resolveWinningHook(
        records.filter(
          (r) =>
            r.source !== "manual" &&
            r.source !== "curated" &&
            r.source !== "telemetry"
        ),
        200
      ).source
    ).toBe("llm_guess");
  });

  it("forces llm_guess and fallback to unverified even if marked verified", () => {
    const llm = resolveWinningHook(
      [
        makeRecord({
          source: "llm_guess",
          confidence: 0.99,
          status: "verified",
        }),
      ],
      200
    );
    expect(llm.status).toBe("unverified");
    expect(llm.confidence).toBeLessThanOrEqual(0.45);
  });

  it("picks highest version within the same source tier", () => {
    const winner = resolveWinningHook(
      [
        makeRecord({ id: "v1", source: "manual", version: 1, startSec: 20, endSec: 65, status: "verified" }),
        makeRecord({ id: "v3", source: "manual", version: 3, startSec: 35, endSec: 80, status: "verified" }),
        makeRecord({ id: "v2", source: "manual", version: 2, startSec: 25, endSec: 70, status: "verified" }),
      ],
      200
    );
    expect(winner.version).toBe(3);
    expect(winner.startSec).toBe(35);
  });

  it("validates minimum 5s window in SaveManualHookInputSchema", () => {
    expect(
      SaveManualHookInputSchema.safeParse({
        trackId: "track-1",
        startSec: 40,
        endSec: 42,
      }).success
    ).toBe(false);

    expect(
      SaveManualHookInputSchema.safeParse({
        trackId: "track-1",
        startSec: 40,
        endSec: 75,
      }).success
    ).toBe(true);
  });
});
