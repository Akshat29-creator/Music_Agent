import { describe, expect, it } from "vitest";
import { computeTelemetryHookProposal, type StoredTelemetryEvent } from "./telemetry-service";
import { loadValidLastSet, RESUME_WINDOW_MS, saveLastSet } from "../reliability/session-storage";
import { buildSpotifyPkceAuthUrl } from "../player/spotify-provider";
import { DEMO_TRACKS } from "../player/demo-tracks";

describe("Telemetry clustering job", () => {
  it("requires >= 20 agreeing sessions before nudging hook window", () => {
    const tooFew: StoredTelemetryEvent[] = Array.from({ length: 10 }, (_, i) => ({
      id: `t-${i}`,
      trackId: "track-1",
      sessionId: `sess-000000-${i}`,
      event: "replay",
      atSec: 54,
      ts: new Date().toISOString(),
    }));

    expect(
      computeTelemetryHookProposal({
        trackId: "track-1",
        currentStartSec: 40,
        currentEndSec: 85,
        durationSec: 215,
        events: tooFew,
      })
    ).toBeNull();

    const enough: StoredTelemetryEvent[] = Array.from({ length: 22 }, (_, i) => ({
      id: `t-${i}`,
      trackId: "track-1",
      sessionId: `sess-000000-${i}`,
      event: "replay",
      atSec: 54 + (i % 3),
      ts: new Date().toISOString(),
    }));

    const proposal = computeTelemetryHookProposal({
      trackId: "track-1",
      currentStartSec: 40,
      currentEndSec: 85,
      durationSec: 215,
      events: enough,
    });

    expect(proposal).not.toBeNull();
    expect(proposal!.source).toBe("telemetry");
    expect(proposal!.startSec).toBe(55);
    expect(proposal!.confidence).toBeGreaterThanOrEqual(0.6);
  });
});

describe("6-hour resume session storage & Spotify PKCE URL", () => {
  it("loads saved set within 6h and expires it after 6h", () => {
    saveLastSet({
      slug: "test-slug",
      setName: "Test Mix",
      vibe: "Party",
      lane: "punjabi:party",
      currentIndex: 1,
      tracks: DEMO_TRACKS,
    });

    const fresh = loadValidLastSet(Date.now() + 60_000);
    expect(fresh?.slug).toBe("test-slug");

    const expired = loadValidLastSet(Date.now() + RESUME_WINDOW_MS + 1000);
    expect(expired).toBeNull();
  });

  it("builds valid Spotify PKCE authorize URL", () => {
    const url = buildSpotifyPkceAuthUrl({
      clientId: "cid-123",
      redirectUri: "http://localhost:3000/callback",
      codeChallenge: "abc-challenge",
    });
    expect(url).toContain("code_challenge_method=S256");
    expect(url).toContain("client_id=cid-123");
  });
});
