"use client";

import type { MoodTheme } from "@/lib/themes/mood-themes";

interface AmbientMoodBackdropProps {
  readonly theme: MoodTheme;
}

const PARTICLE_COORDS = [
  { left: "4%", top: "14%", delay: "0s", size: 15 },
  { left: "11%", top: "58%", delay: "1.2s", size: 11 },
  { left: "18%", top: "28%", delay: "2.5s", size: 16 },
  { left: "24%", top: "76%", delay: "0.7s", size: 12 },
  { left: "31%", top: "18%", delay: "3.1s", size: 14 },
  { left: "38%", top: "48%", delay: "1.8s", size: 10 },
  { left: "44%", top: "82%", delay: "2.9s", size: 15 },
  { left: "51%", top: "22%", delay: "0.4s", size: 13 },
  { left: "57%", top: "64%", delay: "2.1s", size: 16 },
  { left: "63%", top: "14%", delay: "1.5s", size: 11 },
  { left: "69%", top: "44%", delay: "3.4s", size: 14 },
  { left: "75%", top: "74%", delay: "0.9s", size: 12 },
  { left: "81%", top: "26%", delay: "2.7s", size: 15 },
  { left: "87%", top: "56%", delay: "1.1s", size: 13 },
  { left: "93%", top: "19%", delay: "2.2s", size: 14 },
  { left: "96%", top: "78%", delay: "3.6s", size: 11 },
  { left: "8%", top: "84%", delay: "1.7s", size: 13 },
  { left: "48%", top: "36%", delay: "0.2s", size: 11 },
] as const;

const SPARKLE_COORDS = [
  { left: "12%", top: "22%", delay: "0.3s", size: 18 },
  { left: "26%", top: "48%", delay: "1.6s", size: 14 },
  { left: "41%", top: "19%", delay: "2.4s", size: 20 },
  { left: "58%", top: "34%", delay: "0.9s", size: 16 },
  { left: "74%", top: "24%", delay: "1.9s", size: 22 },
  { left: "88%", top: "52%", delay: "2.8s", size: 15 },
  { left: "19%", top: "72%", delay: "1.1s", size: 17 },
  { left: "66%", top: "68%", delay: "0.5s", size: 19 },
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
      <circle cx="100" cy="100" r="94" stroke={color} strokeWidth="1" strokeDasharray="3 5" />
      <circle cx="100" cy="100" r="78" stroke={color} strokeWidth="1.2" strokeOpacity="0.72" />
      <circle cx="100" cy="100" r="58" stroke={color} strokeWidth="1" strokeDasharray="6 4" strokeOpacity="0.6" />
      <circle cx="100" cy="100" r="36" stroke={color} strokeWidth="1.2" />
      <circle cx="100" cy="100" r="15" stroke={color} strokeWidth="1.5" />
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
              strokeOpacity="0.6"
            />
            <circle
              cx={midX.toFixed(1)}
              cy={midY.toFixed(1)}
              r="2.4"
              fill={color}
              fillOpacity="0.78"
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
      viewBox="0 0 1200 118"
      preserveAspectRatio="none"
      className="animate-toran-sway pointer-events-none absolute inset-x-0 top-0 h-24 w-full origin-top opacity-85 will-change-transform sm:h-28"
    >
      {swags.map((x0, idx) => {
        const cx = x0 + 100;
        const x1 = x0 + 200;
        return (
          <g key={idx}>
            <path
              d={`M ${x0} 6 Q ${cx} 76 ${x1} 6`}
              stroke={leafColor}
              strokeWidth="2.8"
              strokeOpacity="0.7"
              fill="none"
            />
            {[0.16, 0.33, 0.5, 0.67, 0.84].map((t, k) => {
              const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
              const by = (1 - t) * (1 - t) * 6 + 2 * (1 - t) * t * 76 + t * t * 6;
              return (
                <g key={k}>
                  <circle
                    cx={bx.toFixed(1)}
                    cy={by.toFixed(1)}
                    r={k === 2 ? 10 : 7.5}
                    fill={k % 2 === 0 ? primary : secondary}
                    fillOpacity="0.92"
                  />
                  <circle
                    cx={bx.toFixed(1)}
                    cy={(by + 15).toFixed(1)}
                    r="3"
                    fill="#fef9c3"
                    fillOpacity="0.82"
                  />
                </g>
              );
            })}
            <line
              x1={x0}
              y1="6"
              x2={x0}
              y2="58"
              stroke={primary}
              strokeWidth="1.8"
              strokeOpacity="0.65"
            />
            <circle cx={x0} cy="60" r="6" fill={secondary} fillOpacity="0.92" />
            <circle cx={x0} cy="70" r="3" fill="#fef08a" fillOpacity="0.85" />
          </g>
        );
      })}
    </svg>
  );
}

function JharokhaFiligreeFrame({
  color,
  mirrored = false,
}: {
  readonly color: string;
  readonly mirrored?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 160 400"
      className={`pointer-events-none absolute top-20 h-[72vh] w-24 opacity-28 sm:w-36 ${
        mirrored ? "right-0 -scale-x-100" : "left-0"
      }`}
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
        strokeWidth="1.3"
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
      {Array.from({ length: 18 }).map((_, i) => {
        const ang = (i * 20 * Math.PI) / 180;
        const x1 = 90 + Math.cos(ang) * 16;
        const y1 = 90 + Math.sin(ang) * 16;
        const x2 = 90 + Math.cos(ang) * (i % 2 === 0 ? 84 : 60);
        const y2 = 90 + Math.sin(ang) * (i % 2 === 0 ? 84 : 60);
        return (
          <g key={i}>
            <line
              x1={x1.toFixed(1)}
              y1={y1.toFixed(1)}
              x2={x2.toFixed(1)}
              y2={y2.toFixed(1)}
              stroke={i % 2 === 0 ? colorA : colorB}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle
              cx={x2.toFixed(1)}
              cy={y2.toFixed(1)}
              r={i % 2 === 0 ? 3.8 : 2.6}
              fill={i % 2 === 0 ? "#fef08a" : colorB}
            />
          </g>
        );
      })}
    </svg>
  );
}

function DiamondSparklesOverlay({
  colorA,
  colorB,
}: {
  readonly colorA: string;
  readonly colorB: string;
}) {
  return (
    <>
      {SPARKLE_COORDS.map((sp, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          className="animate-sparkle-twinkle pointer-events-none absolute will-change-transform"
          style={{
            left: sp.left,
            top: sp.top,
            width: `${sp.size}px`,
            height: `${sp.size}px`,
            animationDelay: sp.delay,
          }}
        >
          <path
            d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z"
            fill={i % 2 === 0 ? colorA : colorB}
            fillOpacity="0.82"
          />
        </svg>
      ))}
    </>
  );
}

function FairyLightJhalar({
  bulbA,
  bulbB,
  rows = 16,
}: {
  readonly bulbA: string;
  readonly bulbB: string;
  readonly rows?: number;
}) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around px-3 opacity-85">
      {Array.from({ length: rows }).map((_, col) => {
        const dropLen = col % 3 === 0 ? 84 : col % 2 === 0 ? 52 : 68;
        return (
          <div
            key={col}
            className="animate-toran-sway flex flex-col items-center will-change-transform"
            style={{ animationDelay: `${col * 0.4}s` }}
          >
            <div className="w-px bg-white/30" style={{ height: `${dropLen}px` }} />
            <div
              className="animate-flame-flicker h-3 w-3 rounded-full blur-[0.5px] will-change-transform"
              style={{
                animationDelay: `${col * 0.22}s`,
                backgroundColor: col % 2 === 0 ? bulbA : bulbB,
                boxShadow: `0 0 16px ${col % 2 === 0 ? bulbA : bulbB}`,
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
      viewBox="0 0 1200 78"
      preserveAspectRatio="none"
      className="animate-toran-sway pointer-events-none absolute inset-x-0 top-0 h-16 w-full opacity-85 will-change-transform"
    >
      {Array.from({ length: 24 }).map((_, i) => {
        const x = i * 50;
        const fill = palette[i % palette.length]!;
        return (
          <g key={i}>
            <polygon
              points={`${x},0 ${x + 50},0 ${x + 25},52`}
              fill={fill}
              fillOpacity="0.72"
              stroke="#fef08a"
              strokeWidth="1.1"
            />
            <circle cx={x + 25} cy="26" r="4" fill="#fef08a" fillOpacity="0.9" />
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
          <JharokhaFiligreeFrame color={theme.secondaryAccent} mirrored />
          <HennaMandalaSvg
            color={theme.accent}
            className="animate-mandala-spin absolute -right-24 top-10 h-[460px] w-[460px] opacity-30 will-change-transform"
          />
          <HennaMandalaSvg
            color={theme.secondaryAccent}
            className="animate-spin-reverse absolute -bottom-28 -left-24 h-[400px] w-[400px] opacity-25 will-change-transform"
          />
          <DiamondSparklesOverlay colorA={theme.accent} colorB="#fef08a" />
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
          <svg
            viewBox="0 0 400 400"
            className="animate-sunburst-spin pointer-events-none absolute left-1/2 -top-44 h-[520px] w-[520px] opacity-20 will-change-transform"
          >
            {Array.from({ length: 12 }).map((_, i) => (
              <polygon
                key={i}
                points="200,200 184,0 216,0"
                fill={i % 2 === 0 ? "#fbbf24" : "#fb923c"}
                transform={`rotate(${i * 30} 200 200)`}
              />
            ))}
          </svg>
          <div
            className="animate-spotlight-sweep absolute left-[8%] top-[-15%] h-[92vh] w-56 origin-top opacity-30 blur-2xl will-change-transform"
            style={{
              background: `linear-gradient(to bottom, ${theme.accent}, transparent)`,
            }}
          />
          <div
            className="animate-spotlight-sweep absolute right-[8%] top-[-15%] h-[92vh] w-56 origin-top opacity-30 blur-2xl will-change-transform"
            style={{
              animationDelay: "2.4s",
              background: `linear-gradient(to bottom, ${theme.secondaryAccent}, transparent)`,
            }}
          />
          <DiamondSparklesOverlay colorA="#fef08a" colorB={theme.secondaryAccent} />
        </>
      );

    case "sangeet-spotlights":
      return (
        <>
          <FairyLightJhalar bulbA="#f59e0b" bulbB="#f472b6" rows={18} />
          <JharokhaFiligreeFrame color={theme.secondaryAccent} />
          <JharokhaFiligreeFrame color={theme.accent} mirrored />
          <div
            className="animate-spotlight-sweep absolute left-[14%] -top-24 h-[112vh] w-60 origin-top opacity-40 blur-2xl will-change-transform"
            style={{
              background: `linear-gradient(to bottom, ${theme.accent}cc, transparent 82%)`,
            }}
          />
          <div
            className="animate-spotlight-sweep absolute right-[14%] -top-24 h-[112vh] w-60 origin-top opacity-40 blur-2xl will-change-transform"
            style={{
              animationDelay: "3.2s",
              background: `linear-gradient(to bottom, ${theme.secondaryAccent}cc, transparent 82%)`,
            }}
          />
          <DiamondSparklesOverlay colorA={theme.accent} colorB={theme.secondaryAccent} />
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
            className="left-[4%] top-[12%] h-52 w-52"
          />
          <FireworkStarburstSvg
            colorA="#fbbf24"
            colorB="#f43f5e"
            className="right-[5%] top-[16%] h-56 w-56"
            delay="1.5s"
          />
          <FireworkStarburstSvg
            colorA="#fef08a"
            colorB="#fb7185"
            className="left-[44%] top-[8%] h-44 w-44"
            delay="2.8s"
          />
          <FireworkStarburstSvg
            colorA="#f43f5e"
            colorB="#fef08a"
            className="right-[22%] bottom-[16%] h-40 w-40"
            delay="0.9s"
          />
          <div
            className="animate-shockwave-ring absolute left-1/2 top-1/2 h-96 w-96 rounded-full border-2 will-change-transform"
            style={{ borderColor: theme.secondaryAccent }}
          />
          <div
            className="animate-shockwave-ring absolute left-1/2 top-1/2 h-96 w-96 rounded-full border will-change-transform"
            style={{ borderColor: theme.accent, animationDelay: "1.3s" }}
          />
          {/* Rising golden Anarkali spark fountains at bottom corners */}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span
              key={i}
              className="animate-fountain-rise absolute bottom-4 h-2.5 w-2.5 rounded-full will-change-transform"
              style={{
                left: i < 3 ? `${6 + i * 3}%` : `${86 + (i - 3) * 3}%`,
                animationDelay: `${i * 0.55}s`,
                backgroundColor: i % 2 === 0 ? "#fef08a" : theme.accent,
                boxShadow: "0 0 14px rgba(251, 191, 36, 0.8)",
              }}
            />
          ))}
        </>
      );

    case "cocktail-bubbles":
      return (
        <>
          <FairyLightJhalar bulbA="#fef08a" bulbB="#22d3ee" rows={16} />
          <DiamondSparklesOverlay colorA={theme.accent} colorB={theme.secondaryAccent} />
          {PARTICLE_COORDS.slice(0, 10).map((p, idx) => (
            <div
              key={idx}
              className="animate-bubble-rise absolute rounded-full border will-change-transform"
              style={{
                left: p.left,
                top: p.top,
                width: `${24 + (idx % 5) * 10}px`,
                height: `${24 + (idx % 5) * 10}px`,
                animationDelay: p.delay,
                borderColor: idx % 2 === 0 ? `${theme.accent}70` : `${theme.secondaryAccent}70`,
                background:
                  idx % 2 === 0
                    ? `radial-gradient(circle at 30% 30%, ${theme.accent}3d, transparent 70%)`
                    : `radial-gradient(circle at 30% 30%, ${theme.secondaryAccent}3d, transparent 70%)`,
              }}
            />
          ))}
        </>
      );

    case "afterparty-lasers":
      return (
        <>
          <div className="club-grid-bg absolute inset-0 opacity-60" />
          {[
            { top: "10%", delay: "0s", g: `${theme.accent}, ${theme.secondaryAccent}` },
            { top: "28%", delay: "1.4s", g: `${theme.secondaryAccent}, #c084fc` },
            { top: "48%", delay: "2.8s", g: `#c084fc, ${theme.accent}` },
            { top: "68%", delay: "0.7s", g: `${theme.accent}, ${theme.secondaryAccent}` },
            { top: "84%", delay: "3.3s", g: `${theme.secondaryAccent}, ${theme.accent}` },
          ].map((beam, idx) => (
            <div
              key={idx}
              className="animate-laser-scan absolute -left-24 h-1.5 w-[132vw] origin-center blur-[1px] will-change-transform"
              style={{
                top: beam.top,
                animationDelay: beam.delay,
                background: `linear-gradient(90deg, transparent, ${beam.g}, transparent)`,
              }}
            />
          ))}
          <div
            className="animate-shockwave-ring absolute left-1/2 top-1/2 h-80 w-80 rounded-full border-2 will-change-transform"
            style={{ borderColor: theme.accent }}
          />
          <DiamondSparklesOverlay colorA={theme.accent} colorB={theme.secondaryAccent} />
        </>
      );

    case "houseparty-equalizer":
      return (
        <>
          <FairyLightJhalar bulbA="#22d3ee" bulbB="#818cf8" rows={16} />
          <div
            className="animate-shockwave-ring absolute left-1/2 top-1/2 h-96 w-96 rounded-full border-2 will-change-transform"
            style={{ borderColor: theme.accent }}
          />
          <div
            className="animate-shockwave-ring absolute left-1/2 top-1/2 h-96 w-96 rounded-full border-2 will-change-transform"
            style={{ borderColor: theme.secondaryAccent, animationDelay: "1.3s" }}
          />
          <DiamondSparklesOverlay colorA={theme.accent} colorB="#f472b6" />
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
            className="animate-mandala-spin absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 opacity-22 will-change-transform"
          />
          {/* Floating glowing sky lanterns (Akash Kandil) */}
          {[
            { left: "10%", top: "24%", delay: "0s" },
            { left: "26%", top: "36%", delay: "1.7s" },
            { left: "72%", top: "28%", delay: "2.4s" },
            { left: "86%", top: "18%", delay: "0.9s" },
          ].map((l, i) => (
            <div
              key={i}
              className="animate-lantern-float absolute will-change-transform"
              style={{ left: l.left, top: l.top, animationDelay: l.delay }}
            >
              <div className="h-12 w-9 rounded-t-2xl rounded-b-lg border border-amber-300/70 bg-gradient-to-b from-amber-300/70 via-orange-500/60 to-rose-500/45 shadow-[0_0_28px_rgba(251,191,36,0.55)]" />
            </div>
          ))}
          <DiamondSparklesOverlay colorA="#fef08a" colorB="#fb7185" />
          {/* 8 flickering earthen Diyas along bottom */}
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-around px-4 pb-6 opacity-85">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((slot) => (
              <div key={slot} className="relative flex flex-col items-center">
                <div
                  className="animate-flame-flicker h-9 w-4 origin-bottom rounded-full blur-[2px] will-change-transform"
                  style={{
                    animationDelay: `${slot * 0.28}s`,
                    background: `radial-gradient(circle, #fef9c3 0%, ${theme.accent} 55%, ${theme.secondaryAccent}55 100%)`,
                  }}
                />
                <div
                  className="mt-0.5 h-3 w-11 rounded-b-full border-t"
                  style={{
                    background: "rgba(180, 83, 9, 0.88)",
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
            className="animate-mandala-spin absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 opacity-28 will-change-transform"
          />
          <HennaMandalaSvg
            color={theme.secondaryAccent}
            className="animate-spin-reverse absolute left-1/2 top-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 opacity-22 will-change-transform"
          />
          {/* Crossed illuminated Dandiya sticks */}
          <div className="animate-dandiya-swing absolute left-[12%] bottom-[16%] h-2 w-24 origin-center rounded-full bg-gradient-to-r from-amber-400 via-rose-400 to-cyan-300 shadow-[0_0_16px_rgba(251,146,60,0.7)] will-change-transform" />
          <div
            className="animate-dandiya-swing absolute right-[12%] bottom-[16%] h-2 w-24 origin-center rounded-full bg-gradient-to-r from-cyan-300 via-rose-400 to-amber-400 shadow-[0_0_16px_rgba(244,63,94,0.7)] will-change-transform"
            style={{ animationDelay: "0.9s" }}
          />
          <DiamondSparklesOverlay colorA={theme.accent} colorB="#f43f5e" />
        </>
      );

    case "gym-pulse":
      return (
        <>
          {[18, 38, 58, 78].map((pct, i) => (
            <div
              key={pct}
              className="animate-streak-slide absolute h-2 w-[82vw] rounded-full opacity-45 blur-[1px] will-change-transform"
              style={{
                top: `${pct}%`,
                animationDelay: `${i * 1.1}s`,
                background: `linear-gradient(90deg, transparent, ${
                  i % 2 === 0 ? theme.accent : theme.secondaryAccent
                }, transparent)`,
              }}
            />
          ))}
          <div
            className="animate-shockwave-ring absolute left-1/2 top-1/2 h-80 w-80 rounded-full border-2 will-change-transform"
            style={{ borderColor: theme.accent }}
          />
        </>
      );

    case "roadtrip-horizon":
      return (
        <>
          <DiamondSparklesOverlay colorA="#fef9c3" colorB={theme.accent} />
          <svg
            viewBox="0 0 1200 180"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full opacity-50"
          >
            <path
              d="M0 180 L0 120 L160 65 L320 115 L520 42 L740 110 L920 55 L1100 105 L1200 72 L1200 180 Z"
              fill="#020810"
            />
          </svg>
          <div
            className="animate-streak-slide absolute bottom-[24%] h-1 w-[94vw] opacity-55 will-change-transform"
            style={{
              background: `linear-gradient(90deg, transparent, ${theme.accent}, ${theme.secondaryAccent}, transparent)`,
            }}
          />
          <div
            className="animate-streak-slide absolute bottom-[15%] h-1.5 w-[84vw] opacity-40 will-change-transform"
            style={{
              animationDelay: "2.1s",
              background: `linear-gradient(90deg, transparent, ${theme.secondaryAccent}, transparent)`,
            }}
          />
        </>
      );

    case "chill-candles":
      return (
        <>
          <FairyLightJhalar bulbA="#fbbf24" bulbB="#818cf8" rows={12} />
          <DiamondSparklesOverlay colorA="#fde68a" colorB={theme.accent} />
          {[
            { left: "10%", delay: "0s" },
            { left: "24%", delay: "0.8s" },
            { right: "24%", delay: "1.4s" },
            { right: "10%", delay: "0.4s" },
          ].map((c, idx) => (
            <div
              key={idx}
              className="animate-flame-flicker absolute bottom-8 h-36 w-36 rounded-full opacity-35 blur-2xl will-change-transform"
              style={{
                left: c.left,
                right: c.right,
                animationDelay: c.delay,
                background: `radial-gradient(circle, ${
                  idx % 2 === 0 ? theme.secondaryAccent : theme.accent
                }, transparent 70%)`,
              }}
            />
          ))}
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
        className="absolute -left-24 -top-24 h-96 w-96 rounded-full opacity-40 blur-3xl transition-colors duration-700"
        style={{ background: theme.accentGlow }}
      />
      <div
        className="absolute -bottom-32 -right-24 h-[28rem] w-[28rem] rounded-full opacity-30 blur-3xl transition-colors duration-700"
        style={{ background: theme.accentGlow }}
      />

      {/* Rich per-mood event decorations & animated lighting */}
      <VariantScenicOverlay theme={theme} />

      {/* 18 multi-depth shaped blossoms / marigold petals / confetti / starlight */}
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
                width: `${p.size + 5}px`,
                height: `${p.size + 5}px`,
                animationDelay: p.delay,
              }}
            >
              {idx % 3 === 0 ? (
                /* Full 6-petal marigold blossom SVG */
                <g fill={fill} fillOpacity="0.72">
                  <circle cx="12" cy="6" r="3.4" />
                  <circle cx="17" cy="9.5" r="3.4" />
                  <circle cx="16.5" cy="15.5" r="3.4" />
                  <circle cx="12" cy="18" r="3.4" />
                  <circle cx="7.5" cy="15.5" r="3.4" />
                  <circle cx="7" cy="9.5" r="3.4" />
                  <circle cx="12" cy="12" r="3" fill="#fef08a" />
                </g>
              ) : (
                <path
                  d="M12 2 C15 6 18 11 12 21 C6 11 9 6 12 2 Z"
                  fill={fill}
                  fillOpacity="0.72"
                />
              )}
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
                  ? `${Math.max(11, p.size)}px`
                  : `${Math.max(6, p.size - 4)}px`,
              animationDelay: p.delay,
              backgroundColor: fill,
              boxShadow: `0 0 14px ${theme.accentGlow}`,
              opacity: 0.56,
            }}
          />
        );
      })}
    </div>
  );
}
