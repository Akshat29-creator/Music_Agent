"use client";

import type { MoodTheme } from "@/lib/themes/mood-themes";

interface AmbientMoodBackdropProps {
  readonly theme: MoodTheme;
}

const PARTICLE_COORDS = [
  { left: "6%", top: "16%", delay: "0s", size: 14 },
  { left: "16%", top: "64%", delay: "1.4s", size: 11 },
  { left: "29%", top: "24%", delay: "2.3s", size: 15 },
  { left: "44%", top: "74%", delay: "0.8s", size: 12 },
  { left: "58%", top: "18%", delay: "3.0s", size: 16 },
  { left: "71%", top: "58%", delay: "1.9s", size: 12 },
  { left: "84%", top: "26%", delay: "0.5s", size: 14 },
  { left: "92%", top: "76%", delay: "2.2s", size: 11 },
  { left: "11%", top: "42%", delay: "2.8s", size: 12 },
  { left: "52%", top: "48%", delay: "1.2s", size: 13 },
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
      <circle cx="100" cy="100" r="92" stroke={color} strokeWidth="1.1" strokeDasharray="3 5" />
      <circle cx="100" cy="100" r="76" stroke={color} strokeWidth="1.2" strokeOpacity="0.7" />
      <circle cx="100" cy="100" r="56" stroke={color} strokeWidth="1" strokeDasharray="6 4" strokeOpacity="0.6" />
      <circle cx="100" cy="100" r="34" stroke={color} strokeWidth="1.2" />
      <circle cx="100" cy="100" r="14" stroke={color} strokeWidth="1.4" />
      {Array.from({ length: 16 }).map((_, i) => {
        const angle = (i * 22.5 * Math.PI) / 180;
        const outerX = 100 + Math.cos(angle) * 90;
        const outerY = 100 + Math.sin(angle) * 90;
        const midX = 100 + Math.cos(angle) * 66;
        const midY = 100 + Math.sin(angle) * 66;
        const c1x = 100 + Math.cos(angle - 0.14) * 58;
        const c1y = 100 + Math.sin(angle - 0.14) * 58;
        const c2x = 100 + Math.cos(angle + 0.14) * 58;
        const c2y = 100 + Math.sin(angle + 0.14) * 58;
        return (
          <g key={i}>
            <path
              d={`M 100 100 Q ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${outerX.toFixed(1)} ${outerY.toFixed(1)} Q ${c2x.toFixed(1)} ${c2y.toFixed(1)} 100 100`}
              stroke={color}
              strokeWidth="0.9"
              strokeOpacity="0.58"
            />
            <circle
              cx={midX.toFixed(1)}
              cy={midY.toFixed(1)}
              r="2.2"
              fill={color}
              fillOpacity="0.72"
            />
          </g>
        );
      })}
    </svg>
  );
}

function ShaadiGendaPhoolCanopy({
  primary,
  secondary,
  leafColor = "#22c55e",
}: {
  readonly primary: string;
  readonly secondary: string;
  readonly leafColor?: string;
}) {
  const swags = [0, 200, 400, 600, 800, 1000];
  return (
    <svg
      viewBox="0 0 1200 110"
      preserveAspectRatio="none"
      className="animate-toran-sway pointer-events-none absolute inset-x-0 top-0 h-24 w-full origin-top opacity-80 will-change-transform sm:h-28"
    >
      {swags.map((x0, idx) => {
        const cx = x0 + 100;
        const x1 = x0 + 200;
        return (
          <g key={idx}>
            <path
              d={`M ${x0} 6 Q ${cx} 74 ${x1} 6`}
              stroke={leafColor}
              strokeWidth="2.5"
              strokeOpacity="0.65"
              fill="none"
            />
            {[0.18, 0.34, 0.5, 0.66, 0.82].map((t, k) => {
              const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
              const by = (1 - t) * (1 - t) * 6 + 2 * (1 - t) * t * 74 + t * t * 6;
              return (
                <g key={k}>
                  <circle
                    cx={bx.toFixed(1)}
                    cy={by.toFixed(1)}
                    r={k === 2 ? 9 : 7}
                    fill={k % 2 === 0 ? primary : secondary}
                    fillOpacity="0.88"
                  />
                  <circle
                    cx={bx.toFixed(1)}
                    cy={(by + 13).toFixed(1)}
                    r="2.8"
                    fill="#fef9c3"
                    fillOpacity="0.72"
                  />
                </g>
              );
            })}
            {/* Hanging floral tassels between arches */}
            <line
              x1={x0}
              y1="6"
              x2={x0}
              y2="52"
              stroke={primary}
              strokeWidth="1.6"
              strokeOpacity="0.6"
            />
            <circle cx={x0} cy="54" r="5" fill={secondary} fillOpacity="0.9" />
          </g>
        );
      })}
    </svg>
  );
}

function JharokhaFiligreeFrame({ color }: { readonly color: string }) {
  return (
    <svg
      viewBox="0 0 160 400"
      className="pointer-events-none absolute left-0 top-20 h-[72vh] w-24 opacity-25 sm:w-36"
      fill="none"
    >
      <path
        d="M 10 10 L 10 390 M 24 26 Q 96 68 24 140 Q 96 200 24 270 Q 96 330 24 385"
        stroke={color}
        strokeWidth="1.8"
      />
      <path
        d="M 16 84 C 66 90 66 130 16 136 M 16 214 C 66 220 66 260 16 266"
        stroke={color}
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
    </svg>
  );
}

function FireworkStarburstSvg({
  colorA,
  colorB,
  className,
  delay = "0s",
}: {
  readonly colorA: string;
  readonly colorB: string;
  readonly className: string;
  readonly delay?: string;
}) {
  return (
    <svg
      viewBox="0 0 180 180"
      className={`animate-skyburst pointer-events-none absolute will-change-transform ${className}`}
      style={{ animationDelay: delay }}
      fill="none"
    >
      {Array.from({ length: 16 }).map((_, i) => {
        const ang = (i * 22.5 * Math.PI) / 180;
        const x1 = 90 + Math.cos(ang) * 20;
        const y1 = 90 + Math.sin(ang) * 20;
        const x2 = 90 + Math.cos(ang) * (i % 2 === 0 ? 82 : 62);
        const y2 = 90 + Math.sin(ang) * (i % 2 === 0 ? 82 : 62);
        return (
          <g key={i}>
            <line
              x1={x1.toFixed(1)}
              y1={y1.toFixed(1)}
              x2={x2.toFixed(1)}
              y2={y2.toFixed(1)}
              stroke={i % 2 === 0 ? colorA : colorB}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle
              cx={x2.toFixed(1)}
              cy={y2.toFixed(1)}
              r={i % 2 === 0 ? 3.5 : 2.5}
              fill={i % 2 === 0 ? "#fef08a" : colorB}
            />
          </g>
        );
      })}
    </svg>
  );
}

function FairyLightJhalar({
  bulbA,
  bulbB,
  rows = 12,
}: {
  readonly bulbA: string;
  readonly bulbB: string;
  readonly rows?: number;
}) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around px-3 opacity-80">
      {Array.from({ length: rows }).map((_, col) => {
        const dropLen = col % 3 === 0 ? 78 : col % 2 === 0 ? 54 : 64;
        return (
          <div
            key={col}
            className="animate-toran-sway flex flex-col items-center will-change-transform"
            style={{ animationDelay: `${col * 0.45}s` }}
          >
            <div
              className="w-px bg-white/25"
              style={{ height: `${dropLen}px` }}
            />
            <div
              className="animate-flame-flicker h-2.5 w-2.5 rounded-full blur-[0.5px] will-change-transform"
              style={{
                animationDelay: `${col * 0.25}s`,
                backgroundColor: col % 2 === 0 ? bulbA : bulbB,
                boxShadow: `0 0 14px ${col % 2 === 0 ? bulbA : bulbB}`,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}

function GarbaBandhaniToran() {
  const palette = ["#fb923c", "#f43f5e", "#facc15", "#22d3ee", "#a855f7"];
  return (
    <svg
      viewBox="0 0 1200 72"
      preserveAspectRatio="none"
      className="animate-toran-sway pointer-events-none absolute inset-x-0 top-0 h-16 w-full opacity-80 will-change-transform"
    >
      {Array.from({ length: 24 }).map((_, i) => {
        const x = i * 50;
        const fill = palette[i % palette.length]!;
        return (
          <g key={i}>
            <polygon
              points={`${x},0 ${x + 50},0 ${x + 25},48`}
              fill={fill}
              fillOpacity="0.68"
              stroke="#fef08a"
              strokeWidth="1"
            />
            <circle cx={x + 25} cy="24" r="3.5" fill="#fef08a" fillOpacity="0.85" />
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
          <ShaadiGendaPhoolCanopy
            primary="#facc15"
            secondary="#fb923c"
            leafColor="#10b981"
          />
          <JharokhaFiligreeFrame color={theme.accent} />
          <HennaMandalaSvg
            color={theme.accent}
            className="animate-mandala-spin absolute -right-24 top-12 h-[440px] w-[440px] opacity-30 will-change-transform"
          />
          <HennaMandalaSvg
            color={theme.secondaryAccent}
            className="animate-mandala-spin absolute -bottom-28 -left-24 h-[380px] w-[380px] opacity-25 will-change-transform"
          />
        </>
      );

    case "haldi-marigolds":
      return (
        <>
          <ShaadiGendaPhoolCanopy
            primary="#fbbf24"
            secondary="#f97316"
            leafColor="#65a30d"
          />
          <div
            className="animate-firework-pulse absolute -top-24 left-1/2 h-[460px] w-[780px] -translate-x-1/2 rounded-full opacity-40 blur-3xl will-change-transform"
            style={{
              background: `radial-gradient(circle, ${theme.accent} 0%, ${theme.secondaryAccent}77 45%, transparent 72%)`,
            }}
          />
          <div
            className="animate-spotlight-sweep absolute left-[10%] top-[-15%] h-[90vh] w-52 origin-top opacity-30 blur-2xl will-change-transform"
            style={{
              background: `linear-gradient(to bottom, ${theme.accent}, transparent)`,
            }}
          />
          <div
            className="animate-spotlight-sweep absolute right-[10%] top-[-15%] h-[90vh] w-52 origin-top opacity-30 blur-2xl will-change-transform"
            style={{
              animationDelay: "2.4s",
              background: `linear-gradient(to bottom, ${theme.secondaryAccent}, transparent)`,
            }}
          />
        </>
      );

    case "sangeet-spotlights":
      return (
        <>
          <FairyLightJhalar bulbA="#f59e0b" bulbB="#f472b6" rows={16} />
          <JharokhaFiligreeFrame color={theme.secondaryAccent} />
          <div
            className="animate-spotlight-sweep absolute left-[16%] -top-24 h-[112vh] w-60 origin-top opacity-38 blur-2xl will-change-transform"
            style={{
              background: `linear-gradient(to bottom, ${theme.accent}cc, transparent 80%)`,
            }}
          />
          <div
            className="animate-spotlight-sweep absolute right-[16%] -top-24 h-[112vh] w-60 origin-top opacity-38 blur-2xl will-change-transform"
            style={{
              animationDelay: "3.4s",
              background: `linear-gradient(to bottom, ${theme.secondaryAccent}cc, transparent 80%)`,
            }}
          />
        </>
      );

    case "baraat-fireworks":
      return (
        <>
          <ShaadiGendaPhoolCanopy
            primary="#fb7185"
            secondary="#fbbf24"
            leafColor="#f59e0b"
          />
          <FireworkStarburstSvg
            colorA="#fb7185"
            colorB="#fbbf24"
            className="left-[5%] top-[14%] h-48 w-48"
          />
          <FireworkStarburstSvg
            colorA="#fbbf24"
            colorB="#f43f5e"
            className="right-[6%] top-[18%] h-56 w-56"
            delay="1.8s"
          />
          <FireworkStarburstSvg
            colorA="#fef08a"
            colorB="#fb7185"
            className="left-[42%] top-[8%] h-44 w-44"
            delay="3.2s"
          />
          <div
            className="animate-bpm-pulse absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 opacity-20 will-change-transform"
            style={{ borderColor: theme.secondaryAccent }}
          />
        </>
      );

    case "cocktail-bubbles":
      return (
        <>
          <FairyLightJhalar bulbA="#fef08a" bulbB="#22d3ee" rows={14} />
          {PARTICLE_COORDS.slice(0, 7).map((p, idx) => (
            <div
              key={idx}
              className="animate-bubble-rise absolute rounded-full border will-change-transform"
              style={{
                left: p.left,
                top: p.top,
                width: `${28 + idx * 8}px`,
                height: `${28 + idx * 8}px`,
                animationDelay: p.delay,
                borderColor: idx % 2 === 0 ? `${theme.accent}66` : `${theme.secondaryAccent}66`,
                background:
                  idx % 2 === 0
                    ? `radial-gradient(circle at 30% 30%, ${theme.accent}35, transparent 70%)`
                    : `radial-gradient(circle at 30% 30%, ${theme.secondaryAccent}35, transparent 70%)`,
              }}
            />
          ))}
        </>
      );

    case "afterparty-lasers":
      return (
        <>
          <div
            className="club-grid-bg absolute inset-0 opacity-50"
          />
          <div
            className="animate-laser-scan absolute -left-24 top-12 h-1.5 w-[132vw] origin-center blur-[1px] will-change-transform"
            style={{
              background: `linear-gradient(90deg, transparent, ${theme.accent}, ${theme.secondaryAccent}, transparent)`,
            }}
          />
          <div
            className="animate-laser-scan absolute -left-24 top-52 h-1 w-[132vw] origin-center blur-[1px] will-change-transform"
            style={{
              animationDelay: "2.1s",
              background: `linear-gradient(90deg, transparent, ${theme.secondaryAccent}, #c084fc, transparent)`,
            }}
          />
          <div
            className="animate-laser-scan absolute -left-24 bottom-36 h-1.5 w-[132vw] origin-center blur-[1px] will-change-transform"
            style={{
              animationDelay: "3.9s",
              background: `linear-gradient(90deg, transparent, ${theme.accent}, transparent)`,
            }}
          />
        </>
      );

    case "houseparty-equalizer":
      return (
        <>
          <FairyLightJhalar bulbA="#22d3ee" bulbB="#818cf8" rows={14} />
          <div
            className="animate-bpm-pulse absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 opacity-25 will-change-transform"
            style={{ borderColor: theme.accent }}
          />
          <div
            className="animate-bpm-pulse absolute left-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full border opacity-18 will-change-transform"
            style={{ borderColor: theme.secondaryAccent, animationDelay: "0.25s" }}
          />
        </>
      );

    case "diwali-diyas":
      return (
        <>
          <ShaadiGendaPhoolCanopy
            primary="#facc15"
            secondary="#fb7185"
            leafColor="#fb923c"
          />
          <HennaMandalaSvg
            color="#facc15"
            className="animate-mandala-spin absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 opacity-18 will-change-transform"
          />
          {/* Floating glowing sky lanterns (Akash Kandil) */}
          {[
            { left: "14%", top: "24%", delay: "0s" },
            { left: "78%", top: "20%", delay: "2.4s" },
          ].map((l, i) => (
            <div
              key={i}
              className="animate-lantern-float absolute will-change-transform"
              style={{ left: l.left, top: l.top, animationDelay: l.delay }}
            >
              <div className="h-12 w-9 rounded-t-2xl rounded-b-lg border border-amber-300/60 bg-gradient-to-b from-amber-300/60 via-orange-500/50 to-rose-500/40 shadow-[0_0_24px_rgba(251,191,36,0.5)]" />
            </div>
          ))}
          {/* Row of animated earthen Diyas along bottom */}
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-around px-6 pb-8 opacity-80">
            {[0, 1, 2, 3, 4, 5].map((slot) => (
              <div
                key={slot}
                className="relative flex flex-col items-center"
              >
                <div
                  className="animate-flame-flicker h-8 w-4 origin-bottom rounded-full blur-[2px] will-change-transform"
                  style={{
                    animationDelay: `${slot * 0.35}s`,
                    background: `radial-gradient(circle, #fef9c3 0%, ${theme.accent} 55%, ${theme.secondaryAccent}55 100%)`,
                  }}
                />
                <div
                  className="mt-0.5 h-3 w-12 rounded-b-full border-t"
                  style={{
                    background: "rgba(180, 83, 9, 0.85)",
                    borderColor: `${theme.accent}aa`,
                  }}
                />
              </div>
            ))}
          </div>
        </>
      );

    case "garba-mandala":
      return (
        <>
          <GarbaBandhaniToran />
          <HennaMandalaSvg
            color={theme.accent}
            className="animate-mandala-spin absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 opacity-26 will-change-transform"
          />
          <HennaMandalaSvg
            color={theme.secondaryAccent}
            className="animate-mandala-spin absolute -right-24 bottom-4 h-[340px] w-[340px] opacity-20 will-change-transform"
          />
        </>
      );

    case "gym-pulse":
      return (
        <>
          <div
            className="animate-streak-slide absolute top-[20%] h-2 w-[78vw] rounded-full opacity-45 blur-[1px] will-change-transform"
            style={{
              background: `linear-gradient(90deg, transparent, ${theme.accent}, transparent)`,
            }}
          />
          <div
            className="animate-streak-slide absolute top-[50%] h-1.5 w-[88vw] rounded-full opacity-40 blur-[1px] will-change-transform"
            style={{
              animationDelay: "1.6s",
              background: `linear-gradient(90deg, transparent, ${theme.secondaryAccent}, transparent)`,
            }}
          />
          <div
            className="animate-streak-slide absolute top-[78%] h-2 w-[72vw] rounded-full opacity-35 blur-[1px] will-change-transform"
            style={{
              animationDelay: "3.0s",
              background: `linear-gradient(90deg, transparent, ${theme.accent}, transparent)`,
            }}
          />
        </>
      );

    case "roadtrip-horizon":
      return (
        <>
          <svg
            viewBox="0 0 1200 180"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full opacity-45"
          >
            <path
              d="M0 180 L0 120 L160 65 L320 115 L520 42 L740 110 L920 55 L1100 105 L1200 72 L1200 180 Z"
              fill="#020810"
            />
          </svg>
          <div
            className="animate-streak-slide absolute bottom-[24%] h-0.5 w-[92vw] opacity-50 will-change-transform"
            style={{
              background: `linear-gradient(90deg, transparent, ${theme.accent}, ${theme.secondaryAccent}, transparent)`,
            }}
          />
          <div
            className="animate-streak-slide absolute bottom-[16%] h-1 w-[82vw] opacity-35 will-change-transform"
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
          <FairyLightJhalar bulbA="#fbbf24" bulbB="#818cf8" rows={10} />
          <div
            className="animate-flame-flicker absolute bottom-10 left-[12%] h-44 w-44 rounded-full opacity-30 blur-2xl will-change-transform"
            style={{
              background: `radial-gradient(circle, ${theme.secondaryAccent}, transparent 70%)`,
            }}
          />
          <div
            className="animate-flame-flicker absolute bottom-14 right-[12%] h-48 w-48 rounded-full opacity-30 blur-2xl will-change-transform"
            style={{
              animationDelay: "1.3s",
              background: `radial-gradient(circle, ${theme.accent}, transparent 70%)`,
            }}
          />
        </>
      );
  }
}

export function AmbientMoodBackdrop({ theme }: AmbientMoodBackdropProps) {
  const isFloral =
    theme.visualVariant === "mehendi-henna" || theme.visualVariant === "haldi-marigolds";
  const particleAnimClass = isFloral
    ? "animate-petal-drift"
    : theme.visualVariant === "cocktail-bubbles"
      ? "animate-bubble-rise"
      : theme.visualVariant === "houseparty-equalizer" ||
          theme.visualVariant === "sangeet-spotlights"
        ? "animate-confetti-dance"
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
      {/* Dual radial celebration glow reacting to selected mood */}
      <div
        className="absolute -left-24 -top-24 h-96 w-96 rounded-full opacity-35 blur-3xl transition-colors duration-700"
        style={{ background: theme.accentGlow }}
      />
      <div
        className="absolute -bottom-32 -right-24 h-[28rem] w-[28rem] rounded-full opacity-25 blur-3xl transition-colors duration-700"
        style={{ background: theme.accentGlow }}
      />

      {/* Rich per-mood event decorations & animated lighting */}
      <VariantScenicOverlay theme={theme} />

      {/* Drifting shaped marigold blossoms, rose petals, confetti, or starlight */}
      {PARTICLE_COORDS.map((p, idx) => {
        const fill =
          theme.particleStyle === "petals"
            ? idx % 3 === 0
              ? "#fb923c"
              : idx % 3 === 1
                ? "#f472b6"
                : theme.accent
            : idx % 2 === 0
              ? theme.accent
              : theme.secondaryAccent;

        if (isFloral) {
          return (
            <svg
              key={idx}
              viewBox="0 0 24 24"
              className={`${particleAnimClass} absolute will-change-transform`}
              style={{
                left: p.left,
                top: p.top,
                width: `${p.size + 4}px`,
                height: `${p.size + 4}px`,
                animationDelay: p.delay,
              }}
            >
              <path
                d="M12 2 C15 6 18 11 12 21 C6 11 9 6 12 2 Z"
                fill={fill}
                fillOpacity="0.68"
              />
            </svg>
          );
        }

        return (
          <span
            key={idx}
            className={`${particleAnimClass} absolute will-change-transform ${
              theme.particleStyle === "neon" ||
              theme.visualVariant === "houseparty-equalizer"
                ? "rounded-sm"
                : "rounded-full"
            }`}
            style={{
              left: p.left,
              top: p.top,
              width: `${Math.max(6, p.size - 4)}px`,
              height:
                theme.particleStyle === "neon"
                  ? `${Math.max(10, p.size)}px`
                  : `${Math.max(6, p.size - 4)}px`,
              animationDelay: p.delay,
              backgroundColor: fill,
              boxShadow: `0 0 12px ${theme.accentGlow}`,
              opacity: 0.5,
            }}
          />
        );
      })}
    </div>
  );
}
