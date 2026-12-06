"use client";

import type { MoodTheme } from "@/lib/themes/mood-themes";

interface AmbientMoodBackdropProps {
  readonly theme: MoodTheme;
}

const PARTICLE_COORDS = [
  { left: "12%", top: "18%", delay: "0s", size: 12, colorIdx: 0 },
  { left: "28%", top: "42%", delay: "1.4s", size: 10, colorIdx: 1 },
  { left: "47%", top: "24%", delay: "0.7s", size: 14, colorIdx: 0 },
  { left: "66%", top: "14%", delay: "2.1s", size: 11, colorIdx: 1 },
  { left: "81%", top: "36%", delay: "1.1s", size: 13, colorIdx: 0 },
  { left: "91%", top: "58%", delay: "2.8s", size: 10, colorIdx: 1 },
  { left: "18%", top: "74%", delay: "1.9s", size: 12, colorIdx: 1 },
  { left: "58%", top: "79%", delay: "0.4s", size: 11, colorIdx: 0 },
] as const;

export function AmbientMoodBackdrop({ theme }: AmbientMoodBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-colors duration-700"
      style={{
        background: `linear-gradient(180deg, ${theme.bgTop} 0%, ${theme.bgBottom} 100%)`,
      }}
    >
      {/* Subtle Mandala / Club Radial Glow */}
      <div
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage: `radial-gradient(circle at 22% 18%, ${theme.accentGlow}, transparent 48%), radial-gradient(circle at 80% 76%, ${theme.accentGlow}, transparent 52%)`,
        }}
      />

      {/* Festive Garland Trim for Shaadi / Diwali / Garba */}
      {theme.showGarland && (
        <div className="absolute left-0 right-0 top-0 flex h-5 justify-around overflow-hidden opacity-85">
          {Array.from({ length: 18 }).map((_, idx) => (
            <div
              key={idx}
              className="h-5 w-10 rounded-b-full border-b-2 border-emerald-500/70 bg-gradient-to-b from-emerald-700/70 via-amber-400/80 to-rose-500/80"
            />
          ))}
        </div>
      )}

      {/* GPU-composited Floating Petals / Sparks */}
      {PARTICLE_COORDS.map((p, idx) => {
        const bg =
          theme.particleStyle === "petals"
            ? p.colorIdx === 0
              ? "#f59e0b"
              : "#fb7185"
            : theme.particleStyle === "sparks"
              ? p.colorIdx === 0
                ? "#facc15"
                : "#fb923c"
              : theme.accent;

        return (
          <span
            key={idx}
            className="animate-float-petal absolute rounded-full opacity-55 will-change-transform"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height:
                theme.particleStyle === "petals"
                  ? `${Math.round(p.size * 0.65)}px`
                  : `${p.size}px`,
              backgroundColor: bg,
              animationDelay: p.delay,
            }}
          />
        );
      })}
    </div>
  );
}
