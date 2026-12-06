"use client";

import { useEffect, useRef } from "react";
import { Download, ExternalLink, Flame, X } from "lucide-react";
import type { DemoTrack } from "@/lib/player/types";
import { buildYouTubeWatchQueueUrl } from "@/lib/export/youtube-playlist";

interface RecapCardModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly setName: string;
  readonly lane: string;
  readonly tracks: readonly DemoTrack[];
  readonly playedCount: number;
  readonly fireCount: number;
  readonly peakTimeLabel: string;
}

export function computeRecapSummary(params: {
  tracks: readonly DemoTrack[];
  playedCount: number;
  fireCount: number;
  peakTimeLabel: string;
}): {
  songsCount: number;
  durationLabel: string;
  peakTimeLabel: string;
  topFireTitle: string;
} {
  const songsCount = Math.max(1, params.playedCount);
  const totalSec = params.tracks
    .slice(0, songsCount)
    .reduce((acc, t) => acc + (t.hook.endSec - t.hook.startSec), 0);
  const mins = Math.max(1, Math.round(totalSec / 60));
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  const durationLabel = hrs > 0 ? `${hrs}h ${remMins}m` : `${mins}m`;

  const topTrack =
    [...params.tracks]
      .slice(0, Math.max(1, songsCount))
      .sort((a, b) => b.energy - a.energy)[0] ?? params.tracks[0];

  return {
    songsCount,
    durationLabel,
    peakTimeLabel: params.peakTimeLabel,
    topFireTitle: topTrack ? `${topTrack.title} — ${topTrack.artist}` : "CueClub Mix",
  };
}

export function RecapCardModal({
  open,
  onClose,
  setName,
  lane,
  tracks,
  playedCount,
  fireCount,
  peakTimeLabel,
}: RecapCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const summary = computeRecapSummary({
    tracks,
    playedCount,
    fireCount,
    peakTimeLabel,
  });

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    const grad = ctx.createRadialGradient(w * 0.25, h * 0.2, 40, w * 0.5, h * 0.5, w);
    grad.addColorStop(0, "#1d3557");
    grad.addColorStop(0.5, "#0e0e16");
    grad.addColorStop(1, "#07070b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#22d3ee";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("CUECLUB PARTY RECAP", 56, 86);

    ctx.fillStyle = "#f6f6fb";
    ctx.font = "bold 48px sans-serif";
    ctx.fillText(setName.slice(0, 28), 56, 156);

    ctx.fillStyle = "#b8b8cc";
    ctx.font = "24px monospace";
    ctx.fillText(
      `${summary.songsCount} songs · ${summary.durationLabel} · peak at ${summary.peakTimeLabel}`,
      56,
      216
    );

    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(`Top fire: ${summary.topFireTitle.slice(0, 34)}`, 56, 286);
    ctx.fillText(`Total Fires: ${fireCount}`, 56, 332);

    ctx.fillStyle = "#8a8aa3";
    ctx.font = "20px monospace";
    ctx.fillText(`Lane: ${lane} · cueclub.party`, 56, h - 54);
  }, [fireCount, lane, open, setName, summary]);

  if (!open) return null;

  const ytExportUrl = buildYouTubeWatchQueueUrl(tracks);

  const handleDownloadPng = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `cueclub-recap-${Date.now()}.png`;
    a.click();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Party Recap Card"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-lg rounded-3xl border border-white/15 bg-[#0e0e16] p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#f6f6fb]">
            Party Recap &amp; Export
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recap modal"
            className="rounded-full border border-white/15 p-1.5 text-[#b8b8cc] hover:text-[#f6f6fb]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p
          data-testid="recap-summary-text"
          className="mt-3 rounded-2xl border border-white/10 bg-[#161624] p-4 font-mono text-xs text-[#f6f6fb]"
        >
          {summary.songsCount} songs, {summary.durationLabel}, peak at{" "}
          {summary.peakTimeLabel}, top fire: {summary.topFireTitle} ({fireCount}{" "}
          fires)
        </p>

        <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
          <canvas
            ref={canvasRef}
            width={720}
            height={420}
            data-testid="recap-canvas"
            className="h-auto w-full"
          />
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            data-testid="download-recap-btn"
            onClick={handleDownloadPng}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--accent-energy)] px-4 py-2.5 text-xs font-bold text-[#07070b]"
          >
            <Download className="h-4 w-4" />
            Download Recap PNG
          </button>

          <a
            href={ytExportUrl}
            target="_blank"
            rel="noreferrer"
            data-testid="export-youtube-link"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#f6f6fb]"
          >
            <ExternalLink className="h-4 w-4" />
            Open YouTube Playlist
          </a>
        </div>

        <p className="mt-3 flex items-center gap-1.5 font-mono text-[11px] text-[#8a8aa3]">
          <Flame className="h-3.5 w-3.5 text-amber-400" />
          OAuth playlist creation also supported via Google Identity token.
        </p>
      </div>
    </div>
  );
}
