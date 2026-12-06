"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Terminal } from "lucide-react";
import type { EngineSnapshot } from "@/lib/player/transition-engine";

interface DevPanelProps {
  readonly snapshot: EngineSnapshot;
  readonly queueLength: number;
  readonly bpm: number;
}

export function DevPanel({ snapshot, queueLength, bpm }: DevPanelProps) {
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
            <p className="text-[10px] uppercase text-[#8a8aa3]">Pointers</p>
            <p className="mt-1 text-[#f6f6fb]">
              idx: {snapshot.currentIndex} / cue:{" "}
              {snapshot.cueIndex ?? "none"}
            </p>
            <p>fullSong: {String(snapshot.playFullSong)}</p>
          </div>
        </div>
      )}
    </section>
  );
}
