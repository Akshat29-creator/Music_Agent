"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { PlanStepShell } from "@/components/PlanStepShell";
import type { CatalogStats } from "@/lib/db/catalog-repo";
import {
  LANGUAGE_OPTIONS,
  resolveMoodTheme,
} from "@/lib/themes/mood-themes";

interface PlanLanguagesStepProps {
  readonly catalogStats: CatalogStats;
  readonly moodId?: string;
  readonly customVibe?: string;
}

export function PlanLanguagesStep({
  catalogStats,
  moodId,
  customVibe,
}: PlanLanguagesStepProps) {
  const router = useRouter();
  const activeTheme = resolveMoodTheme(moodId ?? "sangeet");
  const [selectedLangs, setSelectedLangs] = useState<string[]>([
    "hindi",
    "punjabi",
  ]);

  const toggleLang = (langId: string) => {
    setSelectedLangs((prev) => {
      if (prev.includes(langId)) {
        return prev.length > 1 ? prev.filter((l) => l !== langId) : prev;
      }
      return [...prev, langId];
    });
  };

  const goToMix = () => {
    const params = new URLSearchParams({
      mood: activeTheme.id,
      langs: selectedLangs.join(","),
    });
    if (customVibe?.trim()) params.set("vibe", customVibe.trim());
    router.push(`/plan/mix?${params.toString()}`);
  };

  return (
    <PlanStepShell
      theme={activeTheme}
      activeStep={2}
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
          href={`/plan?mood=${encodeURIComponent(activeTheme.id)}`}
          className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-[#d4d4e4] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Vibe Selection
        </Link>

        <h1 className="mt-4 font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-[#f6f6fb] sm:text-7xl">
          WHAT ARE WE PLAYING?
        </h1>

        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p className="text-base text-[#d4d4e4]">
            Pick every language your crowd wants during{" "}
            <strong className="text-[#f6f6fb]">{activeTheme.label}</strong>.
          </p>
          <Link
            href={`/plan?mood=${encodeURIComponent(activeTheme.id)}`}
            className="rounded-full border px-3 py-1 font-mono text-xs font-bold uppercase"
            style={{
              borderColor: activeTheme.accent,
              color: activeTheme.accent,
            }}
          >
            {activeTheme.label} · CHANGE
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {LANGUAGE_OPTIONS.map((langOpt) => {
            const active = selectedLangs.includes(langOpt.id);
            const count = catalogStats.byLanguage[langOpt.id] ?? 0;
            return (
              <motion.button
                key={langOpt.id}
                type="button"
                data-testid={`lang-card-${langOpt.id}`}
                whileHover={{ y: -2, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => toggleLang(langOpt.id)}
                className="relative overflow-hidden rounded-2xl border p-5 text-left transition-colors"
                style={{
                  backgroundColor: active ? activeTheme.accent : activeTheme.cardBg,
                  borderColor: active
                    ? activeTheme.accent
                    : activeTheme.cardBorder,
                  color: active ? "#07070b" : "#f6f6fb",
                  boxShadow: active ? `0 0 24px ${activeTheme.accentGlow}` : undefined,
                }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-2xl font-extrabold uppercase">
                      {langOpt.label}
                    </h2>
                    <p
                      className={`mt-1 font-mono text-xs ${
                        active ? "text-[#07070b]/80" : "text-[#b8b8cc]"
                      }`}
                    >
                      {count} DJ songs ready
                    </p>
                  </div>
                  {active && (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/20">
                      <Check className="h-4 w-4" />
                    </span>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>

        <div className="mt-8 flex justify-end">
          <button
            type="button"
            data-testid="wizard-next-btn"
            onClick={goToMix}
            className="inline-flex items-center gap-2 rounded-2xl px-8 py-4 font-display text-lg font-extrabold uppercase text-[#07070b] shadow-xl transition-transform duration-150 hover:scale-[1.03]"
            style={{
              backgroundColor: activeTheme.accent,
              boxShadow: `0 12px 32px ${activeTheme.accentGlow}`,
            }}
          >
            NEXT: FLOW &amp; MIX
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </motion.div>
    </PlanStepShell>
  );
}
