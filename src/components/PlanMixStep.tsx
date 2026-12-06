"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Sliders } from "lucide-react";
import { PlanStepShell } from "@/components/PlanStepShell";
import type { CatalogStats } from "@/lib/db/catalog-repo";
import { resolveAutoCutPolicy } from "@/lib/player/auto-cut";
import { resolveMoodTheme } from "@/lib/themes/mood-themes";
import {
  ERA_OPTIONS,
  TRAJECTORY_OPTIONS,
} from "@/lib/themes/wizard-options";

interface PlanMixStepProps {
  readonly catalogStats: CatalogStats;
  readonly moodId?: string;
  readonly langsParam?: string;
  readonly customVibe?: string;
}

export function PlanMixStep({
  catalogStats,
  moodId,
  langsParam,
  customVibe,
}: PlanMixStepProps) {
  const router = useRouter();
  const activeTheme = resolveMoodTheme(moodId ?? "sangeet");
  const selectedLangs = langsParam
    ? langsParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : ["hindi", "punjabi"];

  const [selectedEra, setSelectedEra] = useState<
    "all" | "latest" | "retro" | "aunty-safe"
  >("all");
  const [selectedTrajectory, setSelectedTrajectory] = useState<
    (typeof TRAJECTORY_OPTIONS)[number]
  >(TRAJECTORY_OPTIONS[0]);

  const autoPolicy = resolveAutoCutPolicy({
    moodId: activeTheme.id,
    lane: activeTheme.lane,
    energyBand: selectedTrajectory.energyBand,
  });

  const launchPlay = () => {
    const composedPrompt =
      customVibe?.trim() ||
      `${activeTheme.prompt}. Crowd: ${selectedEra}. Flow: ${selectedTrajectory.label}.`;
    const params = new URLSearchParams({
      vibe: composedPrompt,
      lane: activeTheme.lane,
      mood: activeTheme.id,
      langs: selectedLangs.join(","),
      era: selectedEra,
      band: selectedTrajectory.energyBand,
      curve: selectedTrajectory.curve.join(","),
    });
    router.push(`/play?${params.toString()}`);
  };

  return (
    <PlanStepShell
      theme={activeTheme}
      activeStep={3}
      totalSongs={catalogStats.total}
      moodParam={activeTheme.id}
      langsParam={selectedLangs.join(",")}
      vibeParam={customVibe}
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Link
          href={`/plan/languages?mood=${encodeURIComponent(activeTheme.id)}${customVibe ? `&vibe=${encodeURIComponent(customVibe)}` : ""}`}
          className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-[#d4d4e4] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Languages
        </Link>

        <h1 className="mt-4 font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-[#f6f6fb] sm:text-6xl">
          DIAL IN THE DJ BOOTH.
        </h1>
        <p className="mt-2 text-base text-[#d4d4e4]">
          Choose crowd era &amp; room energy — auto-cut drops adapt cleanly to{" "}
          <strong className="text-[#f6f6fb]">{activeTheme.label}</strong>.
        </p>

        <div className="mt-7 grid gap-6 md:grid-cols-2">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#b8b8cc]">
              1. Who&apos;s on the Floor? (Era)
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {ERA_OPTIONS.map((era) => {
                const active = selectedEra === era.id;
                return (
                  <button
                    key={era.id}
                    type="button"
                    data-testid={`era-card-${era.id}`}
                    onClick={() => setSelectedEra(era.id)}
                    className="rounded-2xl border p-4 text-left transition-colors"
                    style={{
                      backgroundColor: active
                        ? activeTheme.accent
                        : activeTheme.cardBg,
                      borderColor: active
                        ? activeTheme.accent
                        : activeTheme.cardBorder,
                      color: active ? "#07070b" : "#f6f6fb",
                    }}
                  >
                    <p className="font-display text-base font-extrabold uppercase">
                      {era.label}
                    </p>
                    <p
                      className={`mt-1 text-xs ${
                        active ? "text-[#07070b]/80" : "text-[#b8b8cc]"
                      }`}
                    >
                      {era.sub}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#b8b8cc]">
              2. Energy Curve &amp; Pace
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {TRAJECTORY_OPTIONS.map((tr) => {
                const active = selectedTrajectory.id === tr.id;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    data-testid={`trajectory-card-${tr.id}`}
                    onClick={() => setSelectedTrajectory(tr)}
                    className="rounded-2xl border p-4 text-left transition-colors"
                    style={{
                      backgroundColor: active
                        ? activeTheme.accent
                        : activeTheme.cardBg,
                      borderColor: active
                        ? activeTheme.accent
                        : activeTheme.cardBorder,
                      color: active ? "#07070b" : "#f6f6fb",
                    }}
                  >
                    <p className="font-display text-sm font-extrabold uppercase leading-tight break-words">
                      {tr.label}
                    </p>
                    <p
                      className={`mt-1 text-xs ${
                        active ? "text-[#07070b]/80" : "text-[#b8b8cc]"
                      }`}
                    >
                      {tr.sub}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div
          data-testid="auto-cut-summary-card"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 transition-colors duration-500"
          style={{
            background: activeTheme.panelBg,
            borderColor: activeTheme.cardBorder,
          }}
        >
          <div className="flex items-start gap-3">
            <Sliders
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: activeTheme.accent }}
            />
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#f6f6fb]">
                {autoPolicy.badgeText}
              </p>
              <p className="mt-0.5 text-xs text-[#b8b8cc]">
                {autoPolicy.reason} · Cuts &amp; crossfades automatically match{" "}
                {activeTheme.label} &amp; YouTube Music peaks.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <div className="rounded-full border border-white/15 bg-black/45 px-4 py-2 font-mono text-xs text-[#f6f6fb] backdrop-blur">
            {activeTheme.label} ·{" "}
            {selectedLangs.map((l) => l.toUpperCase()).join(" + ")} ·{" "}
            {selectedEra.toUpperCase()} · {selectedTrajectory.label}
          </div>

          <button
            type="button"
            data-testid="wizard-launch-btn"
            onClick={launchPlay}
            className="inline-flex items-center gap-2 rounded-2xl px-8 py-4 font-display text-lg font-extrabold uppercase text-[#07070b] shadow-xl transition-transform duration-150 hover:scale-[1.03]"
            style={{
              backgroundColor: activeTheme.accent,
              boxShadow: `0 12px 32px ${activeTheme.accentGlow}`,
            }}
          >
            BUILD &amp; DROP SET
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </motion.div>
    </PlanStepShell>
  );
}
