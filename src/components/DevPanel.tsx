"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Terminal } from "lucide-react";
import type { EngineSnapshot } from "@/lib/player/transition-engine";
import type { TransitionType } from "@/lib/player/types";

interface DevPanelProps {
  readonly snapshot: EngineSnapshot;
  readonly queueLength: number;
  readonly bpm: number;
  readonly onOverrideTransition?: (type: TransitionType) => void;
  readonly onToggleFullSong?: (enabled: boolean) => void;
}

export function DevPanel({
  snapshot,
  queueLength,
  bpm,
  onOverrideTransition,
  onToggleFullSong,
}: DevPanelProps) {
  const [open, setOpen] = useState(false);
  const pulseMs = Math.round(60_000 / Math.max(40, bpm));

  return (
    <section
      aria-label="Engine Developer Panel"
      className="mt-6 rounded-3xl border border-white/10 bg-[#0b0b12] px-5 py-4"
    >
      <button
        type="button"
        data-testid="dev-panel-toggle"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#b8b8cc]">
          <Terminal className="h-3.5 w-3.5 text-[var(--accent-energy)]" />
          Dev Diagnostics · Status: {snapshot.status} · Queue: {queueLength}
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-[#b8b8cc]" />
        ) : (
          <ChevronDown className="h-4 w-4 text-[#b8b8cc]" />
        )}
      </button>

      {open && (
        <div
          data-testid="dev-panel-body"
          className="mt-4 grid gap-3 border-t border-white/10 pt-4 font-mono text-xs text-[#b8b8cc] sm:grid-cols-4"
        >
          <div className="rounded-xl border border-white/8 bg-[#12121d] p-3">
            <p className="text-[10px] uppercase text-[#8a8aa3]">Decks</p>
            <p className="mt-1 text-[#f6f6fb]">
              LIVE: {snapshot.liveDeck} · CUE: {snapshot.cueDeck}
            </p>
            <p>cueReady: {String(snapshot.cueReady)}</p>
          </div>
          <div className="rounded-xl border border-white/8 bg-[#12121d] p-3">
            <p className="text-[10px] uppercase text-[#8a8aa3]">Ramps</p>
            <p className="mt-1 text-[#f6f6fb]">
              {snapshot.transitionType} ({snapshot.overlapSec}s)
            </p>
            <p>
              Vol: {Math.round(snapshot.liveVolume * 100)}% /{" "}
              {Math.round(snapshot.cueVolume * 100)}%
            </p>
          </div>
          <div className="rounded-xl border border-white/8 bg-[#12121d] p-3">
            <p className="text-[10px] uppercase text-[#8a8aa3]">Timing</p>
            <p className="mt-1 text-[#f6f6fb]">
              --bpm-pulse-ms: {pulseMs}ms
            </p>
            <p>Playhead: {snapshot.liveTimeSec.toFixed(1)}s</p>
          </div>
          <div className="rounded-xl border border-white/8 bg-[#12121d] p-3">
            <p className="text-[10px] uppercase text-[#8a8aa3]">Pointers &amp; Overrides</p>
            <p className="mt-1 text-[#f6f6fb]">
              idx: {snapshot.currentIndex} / cue:{" "}
              {snapshot.cueIndex ?? "none"}
            </p>
            <p>cut: {snapshot.cutMode} · full: {String(snapshot.playFullSong)}</p>
            {onOverrideTransition && (
              <div className="mt-2 flex flex-wrap gap-1">
                {(["pro-blend", "drop-swap", "beat-cut", "dip"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onOverrideTransition(t)}
                    className={`rounded border px-1.5 py-0.5 text-[10px] ${
                      snapshot.transitionType === t
                        ? "border-[var(--accent-energy)] text-[var(--accent-energy)]"
                        : "border-white/15 text-[#b8b8cc]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
            {onToggleFullSong && (
              <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-[10px] text-[#b8b8cc]">
                <input
                  type="checkbox"
                  checked={snapshot.playFullSong}
                  onChange={(e) => onToggleFullSong(e.target.checked)}
                />
                Play full song
              </label>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
