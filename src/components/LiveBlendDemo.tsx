"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Sparkles } from "lucide-react";
import { computeEqualPowerGains } from "@/lib/transition-math";

const DEMO_DURATION_SEC = 20;
const BLEND_START_SEC = 7;
const BLEND_END_SEC = 14;

export function LiveBlendDemo() {
  const [playing, setPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const deltaSec = (now - lastFrameRef.current) / 1000;
      lastFrameRef.current = now;

      setElapsedSec((prev) => {
        const next = prev + deltaSec;
        return next >= DEMO_DURATION_SEC ? 0 : next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing]);

  const blendProgress =
    elapsedSec <= BLEND_START_SEC
      ? 0
      : elapsedSec >= BLEND_END_SEC
        ? 1
        : (elapsedSec - BLEND_START_SEC) / (BLEND_END_SEC - BLEND_START_SEC);

  const gains = computeEqualPowerGains(blendProgress);
  const isBlending = elapsedSec > BLEND_START_SEC && elapsedSec < BLEND_END_SEC;
  const activeDeck = elapsedSec >= BLEND_END_SEC ? "B" : "A";

  return (
    <section
      aria-label="Live 20-second dual-deck blend preview"
      className="relative z-10 mx-auto w-full max-w-5xl px-5 pb-20 sm:px-8"
    >
      <div className="rounded-3xl border border-white/10 bg-[#0e0e16]/90 p-6 backdrop-blur-xl sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[#b8b8cc]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-energy)]" />
              20s Equal-Power Blend Strip
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-[#f6f6fb] sm:text-2xl">
              {isBlending
                ? "Crossfading Deck A -> Deck B (cos / sin curve)"
                : activeDeck === "A"
                  ? "Deck A Live: Brown Munde (Hook Window)"
                  : "Deck B Live: High Rated Gabru (Hook Window)"}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-energy)] px-5 py-2.5 text-sm font-semibold text-[#07070b] transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98]"
            >
              {playing ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pause Demo
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Preview 20s Blend
                </>
              )}
            </button>
            <button
              type="button"
              aria-label="Restart 20-second blend preview"
              onClick={() => {
                setElapsedSec(0);
                setPlaying(true);
              }}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#f6f6fb] transition-transform duration-150 hover:scale-105"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#161624] p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-widest text-[#b8b8cc]">
                Deck A · 108 BPM · 8A
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-xs text-[#f6f6fb]">
                {Math.round(gains.outGain * 100)}% vol
              </span>
            </div>
            <p className="mt-2 font-display text-lg font-semibold text-[#f6f6fb]">
              Brown Munde
            </p>
            <p className="text-sm text-[#b8b8cc]">AP Dhillon · Punjabi Party</p>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full origin-left rounded-full bg-[#818cf8] will-change-transform"
                style={{ transform: `scaleX(${gains.outGain})` }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#161624] p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-widest text-[#b8b8cc]">
                Deck B · 112 BPM · 9A
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-xs text-[#f6f6fb]">
                {Math.round(gains.inGain * 100)}% vol
              </span>
            </div>
            <p className="mt-2 font-display text-lg font-semibold text-[#f6f6fb]">
              High Rated Gabru
            </p>
            <p className="text-sm text-[#b8b8cc]">
              Guru Randhawa · Punjabi Dance
            </p>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full origin-left rounded-full bg-[var(--accent-energy)] will-change-transform"
                style={{ transform: `scaleX(${gains.inGain})` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex justify-between font-mono text-xs text-[#b8b8cc]">
            <span>00:{elapsedSec.toFixed(0).padStart(2, "0")}</span>
            <span>Blend Window: 00:07 — 00:14</span>
            <span>00:{DEMO_DURATION_SEC}</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full origin-left rounded-full bg-[var(--accent-energy)] will-change-transform"
              style={{ transform: `scaleX(${elapsedSec / DEMO_DURATION_SEC})` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
