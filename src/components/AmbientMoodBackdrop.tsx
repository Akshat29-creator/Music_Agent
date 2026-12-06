"use client";

import type { MoodTheme } from "@/lib/themes/mood-themes";

interface AmbientMoodBackdropProps {
  readonly theme: MoodTheme;
}

const PARTICLE_COORDS = [
  { left: "7%", top: "14%", delay: "0s", size: 8 },
  { left: "19%", top: "68%", delay: "1.3s", size: 6 },
  { left: "33%", top: "24%", delay: "2.4s", size: 9 },
  { left: "48%", top: "78%", delay: "0.9s", size: 7 },
  { left: "61%", top: "18%", delay: "3.1s", size: 10 },
  { left: "74%", top: "62%", delay: "1.8s", size: 6 },
  { left: "86%", top: "29%", delay: "0.4s", size: 8 },
  { left: "92%", top: "82%", delay: "2.1s", size: 7 },
  { left: "13%", top: "42%", delay: "2.8s", size: 6 },
  { left: "56%", top: "48%", delay: "1.5s", size: 8 },
] as const;

function HennaMandalaSvg({
  color,
  className,
}: {
  readonly color: string;
  readonly className: string;
}) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="100" cy="100" r="88" stroke={color} strokeWidth="1.2" strokeDasharray="4 6" />
      <circle cx="100" cy="100" r="68" stroke={color} strokeWidth="1" strokeOpacity="0.65" />
      <circle cx="100" cy="100" r="44" stroke={color} strokeWidth="1.2" strokeOpacity="0.8" />
      <circle cx="100" cy="100" r="18" stroke={color} strokeWidth="1.4" />
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const x2 = 100 + Math.cos(angle) * 86;
        const y2 = 100 + Math.sin(angle) * 86;
        const cx1 = 100 + Math.cos(angle - 0.16) * 56;
        const cy1 = 100 + Math.sin(angle - 0.16) * 56;
        const cx2 = 100 + Math.cos(angle + 0.16) * 56;
        const cy2 = 100 + Math.sin(angle + 0.16) * 56;
        return (
          <g key={i}>
            <line
              x1="100"
              y1="100"
              x2={x2.toFixed(1)}
              y2={y2.toFixed(1)}
              stroke={color}
              strokeWidth="0.8"
              strokeOpacity="0.45"
            />
            <path
              d={`M 100 100 Q ${cx1.toFixed(1)} ${cy1.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)} Q ${cx2.toFixed(1)} ${cy2.toFixed(1)} 100 100`}
              stroke={color}
              strokeWidth="1"
              strokeOpacity="0.6"
            />
            <circle
              cx={(100 + Math.cos(angle) * 76).toFixed(1)}
              cy={(100 + Math.sin(angle) * 76).toFixed(1)}
              r="2.4"
              fill={color}
              fillOpacity="0.7"
            />
          </g>
        );
      })}
    </svg>
  );
}

function VariantScenicOverlay({ theme }: { readonly theme: MoodTheme }) {
  switch (theme.visualVariant) {
    case "mehendi-henna":
      return (
        <>
          <HennaMandalaSvg
            color={theme.accent}
            className="animate-mandala-spin absolute -right-24 -top-20 h-[420px] w-[420px] opacity-25 will-change-transform"
          />
          <HennaMandalaSvg
            color={theme.secondaryAccent}
            className="animate-mandala-spin absolute -bottom-28 -left-24 h-[360px] w-[360px] opacity-20 will-change-transform"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-56 opacity-25"
            style={{
              background: `linear-gradient(to top, ${theme.secondaryAccent}33, transparent)`,
            }}
          />
        </>
      );

    case "haldi-marigolds":
      return (
        <>
          <div
            className="animate-firework-pulse absolute -top-32 left-1/2 h-[440px] w-[760px] -translate-x-1/2 rounded-full opacity-35 blur-3xl will-change-transform"
            style={{
              background: `radial-gradient(circle, ${theme.accent} 0%, ${theme.secondaryAccent}66 45%, transparent 72%)`,
            }}
          />
          <div
            className="animate-spotlight-sweep absolute left-[12%] top-[-15%] h-[85vh] w-44 origin-top opacity-25 blur-2xl will-change-transform"
            style={{
              background: `linear-gradient(to bottom, ${theme.accent}, transparent)`,
            }}
          />
          <div
            className="animate-spotlight-sweep absolute right-[12%] top-[-15%] h-[85vh] w-44 origin-top opacity-25 blur-2xl will-change-transform"
            style={{
              animationDelay: "2.2s",
              background: `linear-gradient(to bottom, ${theme.secondaryAccent}, transparent)`,
            }}
          />
        </>
      );

    case "sangeet-spotlights":
      return (
        <>
          <div
            className="animate-spotlight-sweep absolute left-[16%] -top-24 h-[110vh] w-56 origin-top opacity-35 blur-2xl will-change-transform"
            style={{
              background: `linear-gradient(to bottom, ${theme.accent}cc, transparent 78%)`,
            }}
          />
          <div
            className="animate-spotlight-sweep absolute right-[16%] -top-24 h-[110vh] w-56 origin-top opacity-35 blur-2xl will-change-transform"
            style={{
              animationDelay: "3.4s",
              background: `linear-gradient(to bottom, ${theme.secondaryAccent}cc, transparent 78%)`,
            }}
          />
        </>
      );

    case "baraat-fireworks":
      return (
        <>
          <div
            className="animate-firework-pulse absolute left-[10%] top-[18%] h-72 w-72 rounded-full opacity-35 blur-2xl will-change-transform"
            style={{
              background: `radial-gradient(circle, ${theme.accent} 0%, ${theme.secondaryAccent}44 45%, transparent 70%)`,
            }}
          />
          <div
            className="animate-firework-pulse absolute right-[8%] top-[24%] h-80 w-80 rounded-full opacity-30 blur-2xl will-change-transform"
            style={{
              animationDelay: "1.6s",
              background: `radial-gradient(circle, ${theme.secondaryAccent} 0%, ${theme.accent}55 45%, transparent 72%)`,
            }}
          />
        </>
      );

    case "cocktail-bubbles":
      return (
        <>
          {PARTICLE_COORDS.slice(0, 6).map((p, idx) => (
            <div
              key={idx}
              className="animate-bubble-rise absolute rounded-full border will-change-transform"
              style={{
                left: p.left,
                top: p.top,
                width: `${26 + idx * 8}px`,
                height: `${26 + idx * 8}px`,
                animationDelay: p.delay,
                borderColor: idx % 2 === 0 ? `${theme.accent}55` : `${theme.secondaryAccent}55`,
                background:
                  idx % 2 === 0
                    ? `radial-gradient(circle at 30% 30%, ${theme.accent}33, transparent 70%)`
                    : `radial-gradient(circle at 30% 30%, ${theme.secondaryAccent}33, transparent 70%)`,
              }}
            />
          ))}
        </>
      );

    case "afterparty-lasers":
      return (
        <>
          <div
            className="animate-laser-scan absolute -left-24 top-10 h-1.5 w-[130vw] origin-center blur-[1px] will-change-transform"
            style={{
              background: `linear-gradient(90deg, transparent, ${theme.accent}, ${theme.secondaryAccent}, transparent)`,
            }}
          />
          <div
            className="animate-laser-scan absolute -left-24 top-48 h-1 w-[130vw] origin-center blur-[1px] will-change-transform"
            style={{
              animationDelay: "2.3s",
              background: `linear-gradient(90deg, transparent, ${theme.secondaryAccent}, ${theme.accent}, transparent)`,
            }}
          />
          <div
            className="animate-laser-scan absolute -left-24 bottom-36 h-1.5 w-[130vw] origin-center blur-[1px] will-change-transform"
            style={{
              animationDelay: "4.1s",
              background: `linear-gradient(90deg, transparent, ${theme.accent}, transparent)`,
            }}
          />
        </>
      );

    case "houseparty-equalizer":
      return (
        <>
          <div
            className="animate-bpm-pulse absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border opacity-25 will-change-transform"
            style={{ borderColor: theme.accent }}
          />
          <div
            className="animate-bpm-pulse absolute left-1/2 top-1/2 h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full border opacity-15 will-change-transform"
            style={{ borderColor: theme.secondaryAccent, animationDelay: "0.25s" }}
          />
        </>
      );

    case "diwali-diyas":
      return (
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-around px-6 pb-8 opacity-65">
          {[0, 1, 2, 3, 4].map((slot) => (
            <div
              key={slot}
              className="animate-diya-glow relative flex flex-col items-center will-change-transform"
              style={{ animationDelay: `${slot * 0.9}s` }}
            >
              <div
                className="h-10 w-6 rounded-full blur-md"
                style={{
                  background: `radial-gradient(circle, #fef08a 0%, ${theme.accent} 55%, ${theme.secondaryAccent}44 100%)`,
                }}
              />
              <div
                className="mt-1 h-2.5 w-10 rounded-b-full border-t"
                style={{
                  background: "rgba(180, 83, 9, 0.7)",
                  borderColor: `${theme.accent}88`,
                }}
              />
            </div>
          ))}
        </div>
      );

    case "garba-mandala":
      return (
        <HennaMandalaSvg
          color={theme.accent}
          className="animate-mandala-spin absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 opacity-20 will-change-transform"
        />
      );

    case "gym-pulse":
      return (
        <>
          <div
            className="animate-streak-slide absolute top-[22%] h-1.5 w-[75vw] rounded-full opacity-40 blur-[1px] will-change-transform"
            style={{
              background: `linear-gradient(90deg, transparent, ${theme.accent}, transparent)`,
            }}
          />
          <div
            className="animate-streak-slide absolute top-[54%] h-1 w-[85vw] rounded-full opacity-35 blur-[1px] will-change-transform"
            style={{
              animationDelay: "1.8s",
              background: `linear-gradient(90deg, transparent, ${theme.secondaryAccent}, transparent)`,
            }}
          />
          <div
            className="animate-streak-slide absolute top-[78%] h-1.5 w-[70vw] rounded-full opacity-30 blur-[1px] will-change-transform"
            style={{
              animationDelay: "3.1s",
              background: `linear-gradient(90deg, transparent, ${theme.accent}, transparent)`,
            }}
          />
        </>
      );

    case "roadtrip-horizon":
      return (
        <>
          <div
            className="animate-streak-slide absolute bottom-[26%] h-0.5 w-[90vw] opacity-40 will-change-transform"
            style={{
              background: `linear-gradient(90deg, transparent, ${theme.accent}, ${theme.secondaryAccent}, transparent)`,
            }}
          />
          <div
            className="animate-streak-slide absolute bottom-[18%] h-1 w-[80vw] opacity-30 will-change-transform"
            style={{
              animationDelay: "2.4s",
              background: `linear-gradient(90deg, transparent, ${theme.secondaryAccent}, transparent)`,
            }}
          />
        </>
      );

    case "chill-candles":
      return (
        <>
          <div
            className="animate-diya-glow absolute bottom-12 left-[14%] h-44 w-44 rounded-full opacity-25 blur-2xl will-change-transform"
            style={{
              background: `radial-gradient(circle, ${theme.secondaryAccent}, transparent 70%)`,
            }}
          />
          <div
            className="animate-diya-glow absolute bottom-16 right-[14%] h-48 w-48 rounded-full opacity-25 blur-2xl will-change-transform"
            style={{
              animationDelay: "2.2s",
              background: `radial-gradient(circle, ${theme.accent}, transparent 70%)`,
            }}
          />
        </>
      );
  }
}

export function AmbientMoodBackdrop({ theme }: AmbientMoodBackdropProps) {
  const particleAnimClass =
    theme.visualVariant === "mehendi-henna" || theme.visualVariant === "haldi-marigolds"
      ? "animate-marigold-fall"
      : theme.visualVariant === "cocktail-bubbles"
        ? "animate-bubble-rise"
        : "animate-float-petal";

  return (
    <div
      aria-hidden="true"
      data-testid="ambient-mood-backdrop"
      data-visual-variant={theme.visualVariant}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-colors duration-700"
      style={{
        background: `linear-gradient(160deg, ${theme.bgTop} 0%, ${theme.bgBottom} 72%, #050508 100%)`,
      }}
    >
      {/* Dual radial glow reacting to selected mood */}
      <div
        className="absolute -left-24 -top-24 h-96 w-96 rounded-full opacity-35 blur-3xl transition-colors duration-700"
        style={{ background: theme.accentGlow }}
      />
      <div
        className="absolute -bottom-32 -right-24 h-[28rem] w-[28rem] rounded-full opacity-25 blur-3xl transition-colors duration-700"
        style={{ background: theme.accentGlow }}
      />

      {/* Distinct scenic mood overlay & animated lighting/motifs */}
      <VariantScenicOverlay theme={theme} />

      {/* Marigold garland toran banner at top on Shaadi/festive modes */}
      {theme.showGarland && (
        <div
          className="absolute inset-x-0 top-0 h-14 opacity-50"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20px 14px, #facc15 5px, transparent 6px), radial-gradient(circle at 44px 20px, #fb923c 5px, transparent 6px), radial-gradient(circle at 68px 14px, #f43f5e 4px, transparent 5px)",
            backgroundSize: "88px 44px",
          }}
        />
      )}

      {/* Subtle floating petals / sparks / stars (GPU-composited transform+opacity only) */}
      {PARTICLE_COORDS.map((p, idx) => (
        <span
          key={idx}
          className={`${particleAnimClass} absolute rounded-full will-change-transform`}
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height:
              theme.particleStyle === "petals"
                ? `${Math.round(p.size * 1.45)}px`
                : `${p.size}px`,
            animationDelay: p.delay,
            backgroundColor:
              theme.particleStyle === "petals"
                ? idx % 3 === 0
                  ? "#fb923c"
                  : idx % 3 === 1
                    ? "#f472b6"
                    : theme.accent
                : theme.accent,
            boxShadow: `0 0 12px ${theme.accentGlow}`,
            opacity: 0.45,
          }}
        />
      ))}
    </div>
  );
}
