"use client";

import { memo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Flame, Pause, Play, Sparkles } from "lucide-react";
import { getEnergyAccent } from "@/lib/design-tokens";
import { triggerHaptic } from "@/lib/haptics";
import type { DemoTrack } from "@/lib/player/types";
import type { MoodTheme } from "@/lib/themes/mood-themes";

interface HeroStageProps {
  readonly liveTrack: DemoTrack;
  readonly cueTrack: DemoTrack | null;
  readonly isPlaying: boolean;
  readonly isBlending: boolean;
  readonly liveTimeSec: number;
  readonly fireCount: number;
  readonly theme?: MoodTheme;
  readonly onFire: () => void;
  readonly onTogglePlay?: () => void;
  readonly onSeekSec?: (seconds: number) => void;
}

function HeroStageImpl({
  liveTrack,
  cueTrack,
  isPlaying,
  isBlending,
  liveTimeSec,
  fireCount,
  theme,
  onFire,
  onTogglePlay,
  onSeekSec,
}: HeroStageProps) {
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const [imgError, setImgError] = useState<Record<string, boolean>>({});

  const liveAccent = getEnergyAccent(liveTrack.energy);
  const cueAccent = cueTrack ? getEnergyAccent(cueTrack.energy) : liveAccent;

  const duration = Math.max(1, liveTrack.durationSec);
  const hookLeftPct = (liveTrack.hook.startSec / duration) * 100;
  const hookWidthPct = Math.max(
    4,
    ((liveTrack.hook.endSec - liveTrack.hook.startSec) / duration) * 100
  );
  const playheadRatio = Math.min(1, Math.max(0, liveTimeSec / duration));
  const confPct = Math.round(liveTrack.hook.confidence * 100);

  const outerRingVariantClass =
    theme?.visualVariant === "mehendi-henna" || theme?.visualVariant === "garba-mandala"
      ? "border-dashed border-2"
      : theme?.visualVariant === "afterparty-lasers" || theme?.visualVariant === "gym-pulse"
        ? "border-2"
        : "border";

  return (
    <div
      data-testid="hero-stage-card"
      data-visual-variant={theme?.visualVariant ?? "default"}
      className="relative overflow-hidden rounded-3xl border border-white/10 p-5 transition-colors duration-500 sm:p-6"
      style={{
        background: theme?.panelSurface ?? "#0b0b12",
        borderColor: theme?.cardBorder,
      }}
    >
      {/* Mood-specific interior aura + stage corner glow */}
      {theme && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full opacity-30 blur-3xl transition-colors duration-700"
            style={{
              background: `radial-gradient(circle, ${theme.secondaryAccent}, ${theme.accentGlow}, transparent 70%)`,
            }}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -left-16 -bottom-16 h-48 w-48 rounded-full opacity-25 blur-3xl transition-colors duration-700 ${
              isPlaying ? "animate-bpm-pulse" : ""
            }`}
            style={{
              background: `radial-gradient(circle, ${theme.accent}, transparent 70%)`,
            }}
          />
        </>
      )}
      {theme && (
        <div
          data-testid="hero-mood-ornament"
          className="relative z-10 mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/25 px-3.5 py-2 backdrop-blur-sm"
          style={{ borderColor: theme.cardBorder }}
        >
          <span
            className="font-mono text-[11px] font-bold uppercase tracking-widest"
            style={{ color: theme.accent }}
          >
            {theme.ornamentLabel}
          </span>
          <span className="font-mono text-[11px] text-[#d4d4e4]">
            {theme.cutStrategyLabel}
          </span>
        </div>
      )}
      {/* Subtle accent color wipe during crossfade blend */}
      <AnimatePresence>
        {isBlending && (
          <motion.div
            key="color-wipe"
            aria-hidden="true"
            initial={{ opacity: 0, scaleX: 0 }}
            animate={{ opacity: 0.22, scaleX: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-0 origin-left will-change-transform"
            style={{
              background: `linear-gradient(90deg, ${liveAccent.primary}, ${cueAccent.primary})`,
            }}
          />
        )}
      </AnimatePresence>

      <div className="relative grid items-center gap-6 md:grid-cols-[200px_1fr]">
        {/* Parallax Art + Vinyl Ring + BPM-synced Pulse */}
        <div
          ref={tiltRef}
          onPointerMove={(e) => {
            if (
              window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
              !window.matchMedia("(pointer: fine)").matches ||
              !tiltRef.current
            ) {
              return;
            }
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            tiltRef.current.style.transform = `perspective(700px) rotateX(${(-ny * 10).toFixed(2)}deg) rotateY(${(nx * 10).toFixed(2)}deg)`;
          }}
          onPointerLeave={() => {
            if (tiltRef.current) {
              tiltRef.current.style.transform =
                "perspective(700px) rotateX(0deg) rotateY(0deg)";
            }
          }}
          className="relative mx-auto flex h-44 w-44 items-center justify-center"
          style={{
            transform: "perspective(700px) rotateX(0deg) rotateY(0deg)",
            transition: "transform 180ms ease-out",
          }}
        >
          {/* Expanding harmonic beat wave when playing */}
          {isPlaying && (
            <div
              aria-hidden="true"
              className="animate-shockwave-ring pointer-events-none absolute left-1/2 top-1/2 h-44 w-44 rounded-full border will-change-transform"
              style={{
                borderColor: theme?.secondaryAccent ?? "var(--accent-energy)",
              }}
            />
          )}

          {/* BPM-synced pulse ring */}
          <div
            aria-hidden="true"
            className={`absolute inset-0 rounded-full border-2 border-[var(--accent-energy)]/65 will-change-transform ${
              isPlaying ? "animate-bpm-pulse" : "opacity-25"
            }`}
          />

          {/* Outer counter-rotating decorative mood halo */}
          {theme && (
            <div
              aria-hidden="true"
              className={`animate-spin-reverse absolute inset-1 rounded-full border border-dashed will-change-transform ${
                isPlaying ? "opacity-55" : "opacity-20"
              }`}
              style={{
                animationPlayState: isPlaying ? "running" : "paused",
                borderColor: theme.secondaryAccent,
              }}
            />
          )}

          {/* Spinning vinyl ring */}
          <div
            aria-hidden="true"
            className={`animate-vinyl-spin absolute inset-2 rounded-full ${outerRingVariantClass} bg-[radial-gradient(circle_at_center,#1e1e2e_0%,#08080e_70%)]`}
            style={{
              animationPlayState: isPlaying ? "running" : "paused",
              borderColor: theme?.accent ? `${theme.accent}66` : "rgba(255,255,255,0.15)",
            }}
          />

          {/* Shared-element layoutId cover morph */}
          <AnimatePresence mode="wait">
            <motion.div
              key={liveTrack.id}
              layoutId={`cover-${liveTrack.id}`}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 h-28 w-28 overflow-hidden rounded-full border-2 border-white/25 bg-[#161624] shadow-2xl"
            >
              {!imgError[liveTrack.ytId] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`https://i.ytimg.com/vi/${liveTrack.ytId}/hqdefault.jpg`}
                  alt={`${liveTrack.title} cover art`}
                  onError={() =>
                    setImgError((prev) => ({ ...prev, [liveTrack.ytId]: true }))
                  }
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center font-display text-2xl font-extrabold text-[#07070b]"
                  style={{ background: liveAccent.primary }}
                >
                  {liveTrack.title.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="absolute inset-0 m-auto h-5 w-5 rounded-full border border-white/30 bg-[#07070b]" />
            </motion.div>
          </AnimatePresence>

          {onTogglePlay && (
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? "Pause playback" : "Play set"}
              data-testid="vinyl-play-toggle"
              className="absolute inset-0 z-20 m-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[#07070b]/75 text-[#f6f6fb] opacity-0 backdrop-blur transition-opacity hover:opacity-100 focus:opacity-100"
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            </button>
          )}
        </div>

        {/* Track Telemetry + Confidence Heat Timeline + Up Next Morph Preview */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs text-[#f6f6fb]">
                <Sparkles className="h-3 w-3 text-[var(--accent-energy)]" />
                {Math.round(liveTrack.bpm)} BPM Pulse
              </span>
              {cueTrack && (
                <motion.div
                  key={cueTrack.id}
                  layoutId={`upnext-${cueTrack.id}`}
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#161624] px-3 py-1 font-mono text-xs text-[#b8b8cc]"
                >
                  <span>Up Next:</span>
                  <span className="font-semibold text-[#f6f6fb]">
                    {cueTrack.title}
                  </span>
                </motion.div>
              )}
            </div>

            <motion.button
              type="button"
              data-testid="fire-btn"
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                triggerHaptic(22);
                onFire();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3.5 py-1.5 font-mono text-xs font-bold text-amber-200 transition-transform duration-150 hover:scale-[1.04]"
            >
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              Fire ({fireCount})
            </motion.button>
          </div>

          {/* Live BPM-synced Club Spectrum Bars & 4-Beat Phrase Dots */}
          <div className="flex items-center justify-between gap-4">
            <div
              aria-hidden="true"
              className="flex h-6 items-end gap-1"
            >
              {[
                0, 0.1, 0.22, 0.06, 0.28, 0.14, 0.04, 0.2, 0.12, 0.26, 0.08,
                0.3, 0.18, 0.05, 0.24, 0.11,
              ].map((delay, idx) => (
                <span
                  key={idx}
                  className={`w-1.5 origin-bottom rounded-full will-change-transform ${
                    isPlaying ? "animate-eq-bar" : "opacity-30"
                  }`}
                  style={{
                    height: "100%",
                    animationDelay: `${delay}s`,
                    backgroundColor:
                      theme && idx % 2 === 1 ? theme.secondaryAccent : "var(--accent-energy)",
                    boxShadow: isPlaying
                      ? `0 0 8px ${
                          theme && idx % 2 === 1
                            ? theme.secondaryAccent
                            : theme?.accentGlow ?? "rgba(34,211,238,0.4)"
                        }`
                      : undefined,
                    transform: isPlaying ? undefined : "scaleY(0.25)",
                  }}
                />
              ))}
            </div>

            <div
              aria-hidden="true"
              className="flex items-center gap-1.5 font-mono text-[10px] text-[#8a8aa3]"
            >
              <span>BAR</span>
              {[1, 2, 3, 4].map((beat) => (
                <span
                  key={beat}
                  className={`h-2 w-2 rounded-full bg-[var(--accent-energy)] ${
                    isPlaying ? "animate-bpm-pulse" : "opacity-30"
                  }`}
                  style={{ animationDelay: `${(beat - 1) * 0.14}s` }}
                />
              ))}
            </div>
          </div>

          {/* Interactive Hook Window Timeline (click anywhere to seek) */}
          <div>
            <div className="flex justify-between font-mono text-[11px] text-[#b8b8cc]">
              <span>
                Playhead {Math.floor(liveTimeSec)}s / {liveTrack.durationSec}s
              </span>
              <span>
                Best Part {liveTrack.hook.startSec}s–{liveTrack.hook.endSec}s ·{" "}
                {confPct}% confidence
              </span>
            </div>
            <div
              role={onSeekSec ? "slider" : undefined}
              aria-label="Seek within current track"
              aria-valuemin={0}
              aria-valuemax={liveTrack.durationSec}
              aria-valuenow={Math.round(liveTimeSec)}
              tabIndex={onSeekSec ? 0 : undefined}
              onClick={(e) => {
                if (!onSeekSec) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                onSeekSec(Math.round(ratio * duration));
              }}
              className={`relative mt-2 h-3.5 w-full overflow-hidden rounded-full bg-white/10 ${
                onSeekSec ? "cursor-pointer" : ""
              }`}
            >
              {/* Hook confidence heat highlight */}
              <div
                aria-hidden="true"
                className="absolute top-0 bottom-0 rounded-full"
                style={{
                  left: `${hookLeftPct}%`,
                  width: `${hookWidthPct}%`,
                  background:
                    liveTrack.hook.confidence >= 0.7
                      ? "linear-gradient(90deg, rgba(16,185,129,0.45), rgba(34,211,238,0.65))"
                      : "linear-gradient(90deg, rgba(245,158,11,0.35), rgba(251,113,133,0.45))",
                }}
              />
              {/* Playhead progress (transform only) */}
              <div
                aria-hidden="true"
                className="h-full w-full origin-left bg-[var(--accent-energy)]/80 will-change-transform"
                style={{ transform: `scaleX(${playheadRatio})` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const HeroStage = memo(HeroStageImpl);
