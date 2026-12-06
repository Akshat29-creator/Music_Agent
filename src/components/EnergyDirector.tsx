"use client";

import { useRef } from "react";
import { Flame } from "lucide-react";

interface EnergyDirectorProps {
  readonly curve: readonly number[];
  readonly onChangeCurve: (next: number[]) => void;
  readonly onPeakNow: () => void;
  readonly busy: boolean;
}

const STAGE_LABELS = [
  "Warm",
  "Warm+",
  "Build",
  "Build+",
  "Peak",
  "Peak+",
  "Cruise",
  "Cool",
] as const;

export function EnergyDirector({
  curve,
  onChangeCurve,
  onPeakNow,
  busy,
}: EnergyDirectorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingIndexRef = useRef<number | null>(null);

  const updatePointFromClientY = (idx: number, clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const ratio = 1 - Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    const energy = Math.min(10, Math.max(1, Math.round(1 + ratio * 9)));
    const next = [...curve];
    next[idx] = energy;
    onChangeCurve(next);
  };

  return (
    <section
      aria-label="Energy Director"
      className="rounded-3xl border border-white/10 bg-[#0e0e16] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-[#f6f6fb]">
            Energy Director
          </h2>
          <p className="text-xs text-[#b8b8cc]">
            Drag bars or use arrows to shape warm-up → peak → cooldown
          </p>
        </div>

        <button
          type="button"
          data-testid="peak-now-btn"
          disabled={busy}
          onClick={onPeakNow}
          className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 border border-rose-400/50 px-3.5 py-1.5 font-mono text-xs font-semibold text-rose-200 transition-transform duration-150 hover:scale-[1.03] disabled:opacity-50"
        >
          <Flame className="h-3.5 w-3.5 text-rose-400" />
          Peak now
        </button>
      </div>

      <div
        ref={containerRef}
        className="mt-4 grid h-36 grid-cols-8 items-end gap-2 rounded-2xl border border-white/10 bg-[#07070b] p-3"
      >
        {curve.map((val, idx) => {
          const heightPct = (val / 10) * 100;
          return (
            <div
              key={idx}
              role="slider"
              tabIndex={0}
              aria-label={`Energy stage ${STAGE_LABELS[idx] ?? idx + 1}`}
              aria-valuemin={1}
              aria-valuemax={10}
              aria-valuenow={val}
              data-testid={`energy-bar-${idx}`}
              onPointerDown={(e) => {
                draggingIndexRef.current = idx;
                e.currentTarget.setPointerCapture(e.pointerId);
                updatePointFromClientY(idx, e.clientY, e.currentTarget);
              }}
              onPointerMove={(e) => {
                if (draggingIndexRef.current === idx) {
                  updatePointFromClientY(idx, e.clientY, e.currentTarget);
                }
              }}
              onPointerUp={() => {
                draggingIndexRef.current = null;
              }}
              onKeyDown={(e) => {
                const next = [...curve];
                if (e.key === "ArrowUp") {
                  next[idx] = Math.min(10, val + 1);
                  onChangeCurve(next);
                } else if (e.key === "ArrowDown") {
                  next[idx] = Math.max(1, val - 1);
                  onChangeCurve(next);
                }
              }}
              className="group flex h-full cursor-ns-resize flex-col items-center justify-end gap-1 focus:outline-none"
            >
              <span className="font-mono text-[10px] text-[#b8b8cc]">{val}</span>
              <div className="relative flex h-20 w-full items-end overflow-hidden rounded-lg bg-white/5">
                <div
                  className="w-full origin-bottom rounded-lg bg-[var(--accent-energy)] transition-transform duration-150 will-change-transform"
                  style={{ height: "100%", transform: `scaleY(${heightPct / 100})` }}
                />
              </div>
              <span className="font-mono text-[9px] text-[#8a8aa3]">
                {STAGE_LABELS[idx] ?? idx + 1}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
