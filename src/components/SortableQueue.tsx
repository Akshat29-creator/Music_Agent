"use client";

import { motion, Reorder } from "framer-motion";
import { GripVertical, ListPlus, Lock, Play, X } from "lucide-react";
import type { DemoTrack } from "@/lib/player/types";

export interface QueueDisplayItem {
  readonly uid: string;
  readonly track: DemoTrack;
}

interface SortableQueueProps {
  readonly tracks: readonly DemoTrack[];
  readonly currentIndex: number;
  readonly cueIndex: number | null;
  readonly loading: boolean;
  readonly onReorderTail: (newTail: DemoTrack[]) => void;
  readonly onRemoveTailAt: (tailIndex: number) => void;
  readonly onPlayTrackAt?: (index: number) => void;
  readonly onCueNextAt?: (index: number) => void;
}

export function SortableQueue({
  tracks,
  currentIndex,
  cueIndex,
  loading,
  onReorderTail,
  onRemoveTailAt,
  onPlayTrackAt,
  onCueNextAt,
}: SortableQueueProps) {
  const headEnd =
    cueIndex !== null && cueIndex === currentIndex + 1
      ? cueIndex + 1
      : currentIndex + 1;

  const headTracks = tracks.slice(0, headEnd);
  const tailTracks = tracks.slice(headEnd);

  const tailItems: QueueDisplayItem[] = tailTracks.map((track, idx) => ({
    uid: `${track.id}-tail-${headEnd + idx}`,
    track,
  }));

  if (loading && tracks.length === 0) {
    return (
      <section className="rounded-3xl border border-white/10 bg-[#0e0e16] p-6 lg:col-span-2">
        <div className="h-5 w-48 animate-pulse rounded-lg bg-white/10" />
        <div className="mt-4 space-y-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-2xl border border-white/8 bg-[#12121d]"
            />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-white/10 bg-[#0e0e16] p-6 lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-[#f6f6fb]">
          Live Set Queue ({tracks.length} tracks)
        </h2>
        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#b8b8cc]">
          <Lock className="h-3 w-3 text-[var(--accent-energy)]" />
          Click Play on any track (even mid-set) or drag to reorder
        </span>
      </div>

      {/* Set Energy Arc Mini-Map */}
      {tracks.length > 1 && (
        <div
          aria-label="Set energy arc preview"
          className="mt-3 flex h-7 items-end gap-0.5 rounded-xl border border-white/8 bg-[#07070b] px-2 py-1.5"
        >
          {tracks.slice(0, 30).map((t, i) => (
            <div
              key={`arc-${t.id}-${i}`}
              title={`${i + 1}. ${t.title} (Energy ${t.energy}/10)`}
              className={`flex-1 origin-bottom rounded-t-sm transition-opacity ${
                i === currentIndex
                  ? "bg-[var(--accent-energy)] opacity-100"
                  : i < currentIndex
                    ? "bg-white/20 opacity-40"
                    : "bg-[var(--accent-energy)]/55 opacity-80"
              }`}
              style={{ height: `${Math.max(20, t.energy * 10)}%` }}
            />
          ))}
        </div>
      )}

      <div
        data-testid="live-queue-list"
        className="mt-4 max-h-96 space-y-2 overflow-y-auto pr-1"
      >
        {/* Locked Head (LIVE + CUED) */}
        {headTracks.map((track, idx) => {
          const isLive = idx === currentIndex;
          const isCued = idx === cueIndex;
          return (
            <motion.div
              key={`head-${track.id}-${idx}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.2) }}
              className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                isLive
                  ? "border-[var(--accent-energy)] bg-[#161624]"
                  : "border-white/10 bg-[#12121d]"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://i.ytimg.com/vi/${track.ytId}/default.jpg`}
                  alt=""
                  className="h-10 w-10 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#f6f6fb]">
                    {idx + 1}. {track.title}
                  </p>
                  <p className="text-xs text-[#b8b8cc]">
                    {track.artist} · {track.bpm} BPM · {track.camelotKey} · Energy{" "}
                    {track.energy}/10
                  </p>
                  {track.reason && (
                    <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--accent-energy)]">
                      {track.reason}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {!isLive && onPlayTrackAt && (
                  <button
                    type="button"
                    data-testid={`play-queue-item-${idx}`}
                    onClick={() => onPlayTrackAt(idx)}
                    aria-label={`Play ${track.title} now`}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-energy)]/40 bg-[var(--accent-energy)]/15 px-2.5 py-1 font-mono text-[10px] font-bold text-[#f6f6fb] hover:bg-[var(--accent-energy)]/25"
                  >
                    <Play className="h-3 w-3" />
                    Play
                  </button>
                )}
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] uppercase text-[#f6f6fb]">
                  {isLive ? "LIVE" : isCued ? "CUED" : "LOCKED"}
                </span>
              </div>
            </motion.div>
          );
        })}

        {/* Reorderable & Swipe-to-Remove Unplayed Tail */}
        <Reorder.Group
          axis="y"
          values={tailItems}
          onReorder={(reordered) =>
            onReorderTail(reordered.map((item) => item.track))
          }
          className="space-y-2"
        >
          {tailItems.map((item, tailIdx) => (
            <Reorder.Item
              key={item.uid}
              value={item}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                type: "spring",
                stiffness: 380,
                damping: 32,
                delay: Math.min(tailIdx * 0.025, 0.25),
              }}
              whileDrag={{ scale: 1.02 }}
              className="flex cursor-grab items-center justify-between gap-3 rounded-2xl border border-white/8 bg-[#12121d] px-3.5 py-3 active:cursor-grabbing"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <GripVertical
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[#8a8aa3]"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://i.ytimg.com/vi/${item.track.ytId}/default.jpg`}
                  alt=""
                  className="h-10 w-10 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#f6f6fb]">
                    {headEnd + tailIdx + 1}. {item.track.title}
                  </p>
                  <p className="text-xs text-[#b8b8cc]">
                    {item.track.artist} · {item.track.bpm} BPM ·{" "}
                    {item.track.camelotKey} · Energy {item.track.energy}/10
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {item.track.reason && (
                      <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="truncate font-mono text-[11px] text-[var(--accent-energy)]"
                      >
                        {item.track.reason}
                      </motion.span>
                    )}
                    {item.track.rulesApplied?.map((rule) => (
                      <span
                        key={rule}
                        className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-[#b8b8cc]"
                      >
                        {rule}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {onPlayTrackAt && (
                  <button
                    type="button"
                    aria-label={`Play ${item.track.title} right now`}
                    data-testid={`play-queue-item-${headEnd + tailIdx}`}
                    onClick={() => onPlayTrackAt(headEnd + tailIdx)}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--accent-energy)]/40 bg-[var(--accent-energy)]/15 px-2.5 font-mono text-[10px] font-bold text-[#f6f6fb] hover:bg-[var(--accent-energy)]/30"
                  >
                    <Play className="h-3 w-3" />
                    Play
                  </button>
                )}
                {onCueNextAt && (
                  <button
                    type="button"
                    aria-label={`Cue ${item.track.title} next`}
                    data-testid={`cue-queue-item-${headEnd + tailIdx}`}
                    onClick={() => onCueNextAt(headEnd + tailIdx)}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 font-mono text-[10px] text-[#b8b8cc] hover:border-white/30 hover:text-[#f6f6fb]"
                  >
                    <ListPlus className="h-3 w-3" />
                    Next
                  </button>
                )}
                <button
                  type="button"
                  aria-label={`Remove ${item.track.title} from queue`}
                  data-testid={`remove-tail-${tailIdx}`}
                  onClick={() => onRemoveTailAt(tailIdx)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#b8b8cc] transition-colors hover:border-rose-400/50 hover:text-rose-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </Reorder.Item>
          ))}
        </Reorder.Group>
      </div>
    </section>
  );
}
