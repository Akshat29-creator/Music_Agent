"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, History, Sparkles } from "lucide-react";
import { PlanStepShell } from "@/components/PlanStepShell";
import type { CatalogStats } from "@/lib/db/catalog-repo";
import {
  PARTY_MOODS,
  resolveMoodTheme,
  SHAADI_FUNCTIONS,
  type MoodTheme,
} from "@/lib/themes/mood-themes";
import { getMoodShowcaseImage } from "@/lib/themes/wizard-options";

interface PlanVibeStepProps {
  readonly catalogStats: CatalogStats;
  readonly initialMoodId?: string;
}

export function PlanVibeStep({
  catalogStats,
  initialMoodId,
}: PlanVibeStepProps) {
  const router = useRouter();
  const initialTheme = resolveMoodTheme(initialMoodId ?? "sangeet");
  const [modeTab, setModeTab] = useState<"shaadi" | "party">(
    initialTheme.category
  );
  const [activeTheme, setActiveTheme] = useState<MoodTheme>(initialTheme);
  const [vibeText, setVibeText] = useState("");
  const [resumeSet, setResumeSet] = useState<{
    slug: string;
    lane: string;
    setName: string;
    currentIndex: number;
  } | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("cueclub:lastSet");
      if (raw) {
        setResumeSet(
          JSON.parse(raw) as {
            slug: string;
            lane: string;
            setName: string;
            currentIndex: number;
          }
        );
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  const visibleCards = modeTab === "shaadi" ? SHAADI_FUNCTIONS : PARTY_MOODS;

  const goNext = (moodId: string, customPrompt?: string) => {
    const params = new URLSearchParams({ mood: moodId });
    if (customPrompt?.trim()) params.set("vibe", customPrompt.trim());
    router.push(`/plan/languages?${params.toString()}`);
  };

  return (
    <PlanStepShell
      theme={activeTheme}
      activeStep={1}
      totalSongs={catalogStats.total}
      moodParam={activeTheme.id}
      vibeParam={vibeText}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[#d4d4e4]">
            <Sparkles className="h-3.5 w-3.5" style={{ color: activeTheme.accent }} />
            Hover to preview celebration lights · Click to pick your vibe
          </p>

          <div className="inline-flex rounded-full border border-white/15 bg-black/45 p-1 backdrop-blur">
            <button
              type="button"
              data-testid="tab-shaadi"
              onClick={() => {
                setModeTab("shaadi");
                setActiveTheme(SHAADI_FUNCTIONS[2]!);
              }}
              className={`rounded-full px-4 py-1.5 font-mono text-xs font-bold uppercase transition-colors ${
                modeTab === "shaadi" ? "text-[#07070b]" : "text-[#b8b8cc]"
              }`}
              style={
                modeTab === "shaadi"
                  ? { backgroundColor: activeTheme.accent }
                  : undefined
              }
            >
              Shaadi Mode
            </button>
            <button
              type="button"
              data-testid="tab-party"
              onClick={() => {
                setModeTab("party");
                setActiveTheme(PARTY_MOODS[0]!);
              }}
              className={`rounded-full px-4 py-1.5 font-mono text-xs font-bold uppercase transition-colors ${
                modeTab === "party" ? "text-[#07070b]" : "text-[#b8b8cc]"
              }`}
              style={
                modeTab === "party"
                  ? { backgroundColor: activeTheme.accent }
                  : undefined
              }
            >
              Party Modes
            </button>
          </div>
        </div>

        <h1 className="mt-5 font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-[#f6f6fb] sm:text-7xl">
          {modeTab === "shaadi" ? "WHICH FUNCTION?" : "WHICH PARTY VIBE?"}
        </h1>
        <p className="mt-3 text-base text-[#d4d4e4]">
          {modeTab === "shaadi"
            ? "Pick the wedding ritual — the whole stage, lighting rig, and DJ selection adapt instantly."
            : "House party, Diwali terrace, Navratri Garba circles, or 2AM club drops."}
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCards.map((card) => {
            const selected = card.id === activeTheme.id;
            const thumb = getMoodShowcaseImage(card.id);
            return (
              <motion.button
                key={card.id}
                type="button"
                data-testid={`mood-card-${card.id}`}
                whileHover={{ y: -4, scale: 1.015 }}
                whileTap={{ scale: 0.98 }}
                onMouseEnter={() => setActiveTheme(card)}
                onClick={() => goNext(card.id)}
                className="group relative overflow-hidden rounded-3xl border text-left transition-colors"
                style={{
                  backgroundColor: selected ? card.accent : card.cardBg,
                  borderColor: selected ? card.accent : card.cardBorder,
                  color: selected ? "#07070b" : "#f6f6fb",
                  boxShadow: selected ? `0 0 28px ${card.accentGlow}` : undefined,
                }}
              >
                <div className="relative h-28 w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={thumb}
                    alt={`${card.label} party ambiance`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
                  />
                  <span
                    aria-hidden="true"
                    className="animate-shimmer-sweep pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 group-hover:opacity-100 will-change-transform"
                  />
                  <span className="absolute left-3 top-2.5 rounded-full border border-white/25 bg-black/65 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#f6f6fb]">
                    {card.ornamentLabel}
                  </span>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-xl font-extrabold uppercase tracking-tight">
                      {card.label}
                    </h2>
                    <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
                  </div>
                  <p
                    className={`mt-1.5 text-xs leading-snug ${
                      selected ? "text-[#07070b]/85" : "text-[#d4d4e4]"
                    }`}
                  >
                    {card.subtitle}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>

        <div className="mt-8 rounded-3xl border border-white/15 bg-black/50 p-4 backdrop-blur-xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label htmlFor="room-vibe-input" className="sr-only">
              Describe your room vibe
            </label>
            <input
              id="room-vibe-input"
              type="text"
              value={vibeText}
              onChange={(e) => setVibeText(e.target.value)}
              placeholder="Or describe any custom party vibe (e.g. Farewell night, 60 friends, Punjabi + Bollywood)..."
              className="w-full rounded-2xl border border-white/15 bg-black/50 px-4 py-3 text-sm text-[#f6f6fb] placeholder:text-[#8a8aa3] focus:border-white/40 focus:outline-none sm:text-base"
            />
            <button
              type="button"
              onClick={() => goNext(activeTheme.id, vibeText)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-sm font-extrabold uppercase text-[#07070b] transition-transform duration-150 hover:scale-[1.02]"
              style={{ backgroundColor: activeTheme.accent }}
            >
              Next: Pick Languages
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {resumeSet && (
            <div className="mt-3 flex items-center justify-center">
              <Link
                href={`/s/${encodeURIComponent(resumeSet.slug)}?lane=${encodeURIComponent(resumeSet.lane)}`}
                data-testid="resume-last-set-link"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 font-mono text-xs text-[#f6f6fb]"
              >
                <History className="h-3.5 w-3.5" />
                Resume last set: {resumeSet.setName} (#{resumeSet.currentIndex + 1})
              </Link>
            </div>
          )}
        </div>
      </motion.div>
    </PlanStepShell>
  );
}
