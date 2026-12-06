"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { Disc3, Radio, Sparkles } from "lucide-react";
import { AmbientMoodBackdrop } from "@/components/AmbientMoodBackdrop";
import type { MoodTheme } from "@/lib/themes/mood-themes";

interface PlanStepShellProps {
  readonly theme: MoodTheme;
  readonly activeStep: 1 | 2 | 3;
  readonly totalSongs: number;
  readonly moodParam?: string;
  readonly langsParam?: string;
  readonly vibeParam?: string;
  readonly children: ReactNode;
}

export function PlanStepShell({
  theme,
  activeStep,
  totalSongs,
  moodParam,
  langsParam,
  vibeParam,
  children,
}: PlanStepShellProps) {
  useEffect(() => {
    document.documentElement.style.setProperty("--accent-energy", theme.accent);
    document.documentElement.style.setProperty(
      "--accent-energy-glow",
      theme.accentGlow
    );
  }, [theme]);

  const qsMood = moodParam ?? theme.id;
  const qsLangs = langsParam ?? "hindi,punjabi";
  const qsVibe = vibeParam ? `&vibe=${encodeURIComponent(vibeParam)}` : "";

  const steps = [
    {
      num: 1 as const,
      label: "01 Choose Vibe",
      href: `/plan?mood=${encodeURIComponent(qsMood)}`,
    },
    {
      num: 2 as const,
      label: "02 Languages",
      href: `/plan/languages?mood=${encodeURIComponent(qsMood)}${qsVibe}`,
    },
    {
      num: 3 as const,
      label: "03 Booth & Mix",
      href: `/plan/mix?mood=${encodeURIComponent(qsMood)}&langs=${encodeURIComponent(qsLangs)}${qsVibe}`,
    },
  ];

  return (
    <div
      data-testid="plan-step-shell"
      data-mood={theme.id}
      data-visual-variant={theme.visualVariant}
      className="relative min-h-screen overflow-hidden pb-20"
    >
      <AmbientMoodBackdrop theme={theme} />

      <div className="relative z-10">
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-7 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-black/45 backdrop-blur">
              <Disc3 className="h-5 w-5" style={{ color: theme.accent }} />
            </div>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#f6f6fb]">
              CUECLUB
            </span>
          </Link>

          <nav aria-label="Wizard header" className="flex items-center gap-3">
            <Link
              href="/songs"
              className="rounded-full border border-white/15 bg-black/40 px-3.5 py-1.5 font-mono text-xs font-medium text-[#f6f6fb] backdrop-blur hover:border-white/35"
            >
              Song lists ({totalSongs})
            </Link>
            <span className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1 font-mono text-xs text-[#b8b8cc] md:inline-flex">
              <Radio className="h-3.5 w-3.5" style={{ color: theme.accent }} />
              {theme.ornamentLabel}
            </span>
            <Link
              href={`/play?mood=${encodeURIComponent(theme.id)}&lane=${encodeURIComponent(theme.lane)}`}
              className="rounded-full px-4 py-1.5 text-sm font-bold text-[#07070b] transition-transform duration-150 hover:scale-[1.03]"
              style={{ backgroundColor: theme.accent }}
            >
              Launch Deck
            </Link>
          </nav>
        </header>

        <main className="mx-auto max-w-5xl px-5 pb-12 pt-8 sm:px-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {steps.map((s) => {
                const isActive = activeStep === s.num;
                const isDone = activeStep > s.num;
                return (
                  <Link
                    key={s.num}
                    href={s.href}
                    className={`rounded-full border px-3.5 py-1.5 font-mono text-xs font-bold uppercase tracking-wider transition-transform hover:scale-[1.02] ${
                      isActive
                        ? "border-transparent text-[#07070b]"
                        : isDone
                          ? "border-white/30 bg-black/45 text-[#f6f6fb]"
                          : "border-white/15 bg-black/35 text-[#8a8aa3]"
                    }`}
                    style={isActive ? { backgroundColor: theme.accent } : undefined}
                  >
                    {s.label}
                  </Link>
                );
              })}
            </div>

            <span
              className="inline-flex items-center gap-1.5 rounded-full border bg-black/45 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#f6f6fb] backdrop-blur"
              style={{ borderColor: theme.cardBorder }}
            >
              <Sparkles className="h-3 w-3" style={{ color: theme.accent }} />
              {theme.label} · {theme.cutStrategyLabel}
            </span>
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
