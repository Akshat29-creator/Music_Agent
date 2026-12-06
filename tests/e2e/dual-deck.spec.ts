import { expect, test } from "@playwright/test";

test.describe("Dual-deck YouTube engine", () => {
  test("starts 5-song demo, keeps players >= 200x113, blends/skips, handles error 150 & ad-hold", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      interface StubBehavior {
        blockIds: string[];
        adOnIds: string[];
      }

      const w = window as unknown as {
        __CUECLUB_STUB__?: StubBehavior;
        YT?: unknown;
      };

      w.__CUECLUB_STUB__ = {
        blockIds: ["hjWf8A0YNSE"], // Force track 1 primary YT ID error 150 -> altYtIds fallback
        adOnIds: ["15Sjjl_24x0"], // Force track 3 ad mismatch -> ad-hold chip
      };

      class MockYTPlayer {
        private videoId = "";
        private currentTime = 0;
        private duration = 215;
        private state = -1;
        private events: {
          onReady?: (e: { target: MockYTPlayer }) => void;
          onStateChange?: (e: { data: number; target: MockYTPlayer }) => void;
          onError?: (e: { data: number; target: MockYTPlayer }) => void;
        };

        constructor(
          el: HTMLElement,
          opts: {
            events?: {
              onReady?: (e: { target: MockYTPlayer }) => void;
              onStateChange?: (e: {
                data: number;
                target: MockYTPlayer;
              }) => void;
              onError?: (e: { data: number; target: MockYTPlayer }) => void;
            };
          }
        ) {
          el.setAttribute("data-yt-mounted", "true");
          this.events = opts.events ?? {};
          setTimeout(() => {
            this.events.onReady?.({ target: this });
          }, 20);
        }

        loadVideoById(opts: { videoId: string; startSeconds?: number }) {
          const stub = w.__CUECLUB_STUB__!;
          this.videoId = opts.videoId;
          this.currentTime = opts.startSeconds ?? 0;

          if (stub.blockIds.includes(opts.videoId)) {
            setTimeout(() => {
              this.events.onError?.({ data: 150, target: this });
            }, 20);
            return;
          }

          if (stub.adOnIds.includes(opts.videoId)) {
            this.videoId = "PRE_ROLL_AD_999";
            this.duration = 15;
            this.state = 1;
            setTimeout(() => {
              this.events.onStateChange?.({ data: 1, target: this });
            }, 20);
            return;
          }

          this.duration = 215;
          this.state = 1;
          setTimeout(() => {
            this.events.onStateChange?.({ data: 1, target: this });
          }, 20);
        }

        playVideo() {
          this.state = 1;
          this.events.onStateChange?.({ data: 1, target: this });
        }
        pauseVideo() {
          this.state = 2;
        }
        stopVideo() {
          this.state = 0;
        }
        seekTo(sec: number) {
          this.currentTime = sec;
        }
        setVolume() {}
        mute() {}
        unMute() {}
        getCurrentTime() {
          return this.currentTime;
        }
        getDuration() {
          return this.duration;
        }
        getPlayerState() {
          return this.state;
        }
        getVideoData() {
          return { video_id: this.videoId };
        }
        destroy() {}
      }

      w.YT = {
        Player: MockYTPlayer,
        PlayerState: {
          UNSTARTED: -1,
          ENDED: 0,
          PLAYING: 1,
          PAUSED: 2,
          BUFFERING: 3,
          CUED: 5,
        },
      };
    });

    await page.goto("/play?demo=1");

    // Verify both YT player containers meet minimum visible size 200x113
    for (const id of ["yt-container-A", "yt-container-B"]) {
      const el = page.getByTestId(id);
      await expect(el).toBeVisible();
      const box = await el.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(200);
      expect(box!.height).toBeGreaterThanOrEqual(113);
    }

    const startBtn = page.getByTestId("play-toggle-btn");
    await expect(startBtn).toHaveText(/Start Demo Set/i);
    await startBtn.click();

    await expect(page.getByTestId("deck-role-A")).toHaveText("LIVE");
    await expect(page.getByTestId("deck-role-B")).toHaveText("CUE READY", {
      timeout: 5000,
    });

    // Verify error 150 fallback worked for Track 1
    await expect(page.getByTestId("engine-logs")).toContainText(
      /Embed fallback succeeded for High Rated Gabru/i
    );

    // Open Dev Diagnostics to select beat-cut for deterministic fast skip transition, then skip to Track 2
    await page.getByTestId("dev-panel-toggle").click();
    await page.getByRole("button", { name: "beat-cut" }).click();
    await page.getByTestId("skip-btn").click();

    await expect(page.getByRole("heading", { name: "Brown Munde" })).toBeVisible();
    await expect(page.getByTestId("deck-role-B")).toHaveText("LIVE");

    // Track 3 triggers simulated Ad-Guard -> status chip shows Ad detected while LIVE stays on Brown Munde
    await expect(page.getByTestId("engine-status-chip")).toContainText(
      /Ad detected - holding current song/i,
      { timeout: 5000 }
    );
    await expect(page.getByRole("heading", { name: "Brown Munde" })).toBeVisible();

    // Jump straight to a mid-playlist track ("Lover" at index 4) via queue Play button
    await page.getByTestId("play-queue-item-4").click();
    await expect(page.getByRole("heading", { name: "Lover" })).toBeVisible({
      timeout: 5000,
    });
  });
});
