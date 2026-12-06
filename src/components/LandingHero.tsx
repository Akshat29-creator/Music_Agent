"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Disc3,
  History,
  Radio,
  Sliders,
  Sparkles,
} from "lucide-react";
import type { CatalogStats } from "@/lib/db/catalog-repo";
import {
  loadValidLastSet,
  type LastSetSnapshot,
} from "@/lib/reliability/session-storage";
import {
  LANGUAGE_OPTIONS,
  PARTY_MOODS,
  SHAADI_FUNCTIONS,
  type MoodTheme,
} from "@/lib/themes/mood-themes";
import type { TransitionType } from "@/lib/player/types";
import type { CutMode } from "@/lib/transition-math";
import { AmbientMoodBackdrop } from "@/components/AmbientMoodBackdrop";

interface LandingHeroProps {
  readonly catalogStats: CatalogStats;
}

const ERA_OPTIONS = [
  { id: "all" as const, label: "All Eras", sub: "Best classics + fresh hits" },
  { id: "latest" as const, label: "Latest Hits (2019+)", sub: "Modern viral drops" },
  { id: "retro" as const, label: "90s / 2000s Retro", sub: "Nostalgic sing-alongs" },
  { id: "aunty-safe" as const, label: "Aunty-Safe Family", sub: "Clean hits for every age" },
] as const;

const TRAJECTORY_OPTIONS = [
  {
    id: "build",
    label: "Warm-Up → Peak",
    sub: "Gradual build to midnight",
    energyBand: "peak" as const,
    curve: [4, 5, 6, 7, 8, 9, 10, 8],
  },
  {
    id: "bangers",
    label: "All Bangers",
    sub: "Nonstop 9–10 energy",
    energyBand: "bangers" as const,
    curve: [9, 9, 10, 10, 10, 10, 9, 9],
  },
  {
    id: "wave",
    label: "Rollercoaster Wave",
    sub: "Peaks + breather grooves",
    energyBand: "peak" as const,
    curve: [6, 8, 9, 6, 9, 10, 7, 8],
  },
  {
    id: "chill",
    label: "Slow & Soulful",
    sub: "Velvet acoustic & Sufi",
    energyBand: "chill" as const,
    curve: [3, 4, 4, 5, 5, 4, 4, 3],
  },
] as const;

export function LandingHero({ catalogStats }: LandingHeroProps) {
  const router = useRouter();
  const [step, setStep] = useState<"function" | "languages" | "mix">("function");
  const [modeTab, setModeTab] = useState<"shaadi" | "party">("shaadi");
  const [activeTheme, setActiveTheme] = useState<MoodTheme>(SHAADI_FUNCTIONS[2]!);
  const [selectedLangs, setSelectedLangs] = useState<string[]>([
    "hindi",
    "punjabi",
  ]);
  const [selectedEra, setSelectedEra] = useState<
    "all" | "latest" | "retro" | "aunty-safe"
  >("all");
  const [selectedTrajectory, setSelectedTrajectory] = useState<
    (typeof TRAJECTORY_OPTIONS)[number]
  >(TRAJECTORY_OPTIONS[0]!);
  const [selectedTransition, setSelectedTransition] =
    useState<TransitionType>("pro-blend");
  const [selectedCut, setSelectedCut] = useState<CutMode>("club");
  const [vibeText, setVibeText] = useState(
    "Sangeet night, family + friends, high-energy Bollywood dance & Punjabi wedding hits"
  );
  const [resumeSet, setResumeSet] = useState<LastSetSnapshot | null>(null);

  useEffect(() => {
    setResumeSet(loadValidLastSet());
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty(
      "--accent-energy",
      activeTheme.accent
    );
    document.documentElement.style.setProperty(
      "--accent-energy-glow",
      activeTheme.accentGlow
    );
  }, [activeTheme]);

  const toggleLang = (langId: string) => {
    setSelectedLangs((prev) => {
      if (prev.includes(langId)) {
        return prev.length > 1 ? prev.filter((l) => l !== langId) : prev;
      }
      return [...prev, langId];
    });
  };

  const launchPlay = (promptOverride?: string) => {
    const composedPrompt =
      promptOverride ??
      `${activeTheme.prompt}. Crowd: ${selectedEra}. Flow: ${selectedTrajectory.label}.`;
    const params = new URLSearchParams({
      vibe: composedPrompt,
      lane: activeTheme.lane,
      mood: activeTheme.id,
      langs: selectedLangs.join(","),
      era: selectedEra,
      band: selectedTrajectory.energyBand,
      curve: selectedTrajectory.curve.join(","),
      transition: selectedTransition,
      cut: selectedCut,
    });
    router.push(`/play?${params.toString()}`);
  };

  const visibleCards = modeTab === "shaadi" ? SHAADI_FUNCTIONS : PARTY_MOODS;

  return (
    <div className="relative min-h-[85vh] overflow-hidden">
      <AmbientMoodBackdrop theme={activeTheme} />

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-7 sm:px-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-black/40 backdrop-blur">
            <Disc3 className="h-5 w-5" style={{ color: activeTheme.accent }} />
          </div>
          <span className="font-display text-lg font-extrabold tracking-tight text-[#f6f6fb]">
            CUECLUB
          </span>
        </div>

        <nav aria-label="Primary" className="flex items-center gap-3">
          <Link
            href="/songs"
            data-testid="party-song-lists-link"
            className="rounded-full border border-white/15 bg-black/35 px-3.5 py-1.5 font-mono text-xs font-medium text-[#f6f6fb] backdrop-blur hover:border-white/35"
          >
            Song lists ({catalogStats.total})
          </Link>
          <span className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3 py-1 font-mono text-xs text-[#b8b8cc] md:inline-flex">
            <Radio className="h-3.5 w-3.5" style={{ color: activeTheme.accent }} />
            Pro AI DJ
          </span>
          <button
            type="button"
            onClick={() => launchPlay()}
            className="rounded-full px-4 py-1.5 text-sm font-bold text-[#07070b] transition-transform duration-150 hover:scale-[1.03]"
            style={{ backgroundColor: activeTheme.accent }}
          >
            Launch Deck
          </button>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-12 pt-8 sm:px-8 sm:pt-12">
        {/* 3-Step Wizard Progress Strip */}
        <div className="mb-6 flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-widest">
          {[
            { id: "function" as const, num: "01", label: "Occasion" },
            { id: "languages" as const, num: "02", label: "Languages" },
            { id: "mix" as const, num: "03", label: "Crowd & Mix" },
          ].map((s, idx) => {
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 transition-colors ${
                  active
                    ? "border-transparent font-bold text-[#07070b]"
                    : "border-white/15 bg-black/35 text-[#d4d4e4]"
                }`}
                style={active ? { backgroundColor: activeTheme.accent } : undefined}
              >
                <span>{s.num}</span>
                <span>{s.label}</span>
                {idx < 2 && <span className="sr-only">step</span>}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {step === "function" ? (
            <motion.div
              key="step-function"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/35 px-3.5 py-1 font-mono text-xs uppercase tracking-[0.2em] text-[#f6f6fb]">
                    <Sparkles
                      className="h-3.5 w-3.5"
                      style={{ color: activeTheme.accent }}
                    />
                    The aux, handled. · {catalogStats.total} songs ready
                  </div>
                  <h1 className="mt-4 font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-[#f6f6fb] sm:text-7xl">
                    {modeTab === "shaadi"
                      ? "WHICH FUNCTION?"
                      : "PICK YOUR VIBE."}
                  </h1>
                  <p className="mt-2 text-base text-[#d4d4e4]">
                    {modeTab === "shaadi"
                      ? "Shaadi mode. Pick what's happening right now."
                      : "Party mode. Pick your room and CueClub handles the aux."}
                  </p>
                </div>

                <div className="flex rounded-full border border-white/15 bg-black/40 p-1 backdrop-blur">
                  <button
                    type="button"
                    data-testid="tab-shaadi"
                    onClick={() => {
                      setModeTab("shaadi");
                      setActiveTheme(SHAADI_FUNCTIONS[2]!);
                    }}
                    className={`rounded-full px-4 py-1.5 font-mono text-xs font-bold uppercase ${
                      modeTab === "shaadi"
                        ? "bg-white text-[#07070b]"
                        : "text-[#d4d4e4]"
                    }`}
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
                    className={`rounded-full px-4 py-1.5 font-mono text-xs font-bold uppercase ${
                      modeTab === "party"
                        ? "bg-white text-[#07070b]"
                        : "text-[#d4d4e4]"
                    }`}
                  >
                    Party Modes
                  </button>
                </div>
              </div>

              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibleCards.map((card) => {
                  const selected = card.id === activeTheme.id;
                  return (
                    <motion.button
                      key={card.id}
                      type="button"
                      data-testid={`mood-card-${card.id}`}
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setActiveTheme(card);
                        setVibeText(card.prompt);
                        setStep("languages");
                      }}
                      className="group rounded-2xl border p-5 text-left transition-colors"
                      style={{
                        backgroundColor: selected
                          ? card.accent
                          : card.cardBg,
                        borderColor: selected ? card.accent : card.cardBorder,
                        color: selected ? "#07070b" : "#f6f6fb",
                      }}
                    >
                      <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight">
                        {card.label}
                      </h2>
                      <p
                        className={`mt-2 text-sm leading-snug ${
                          selected ? "text-[#07070b]/85" : "text-[#d4d4e4]"
                        }`}
                      >
                        {card.subtitle}
                      </p>
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-8 rounded-3xl border border-white/15 bg-black/45 p-3 backdrop-blur-xl sm:p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <label htmlFor="room-vibe-input" className="sr-only">
                    Describe your room vibe
                  </label>
                  <input
                    id="room-vibe-input"
                    type="text"
                    value={vibeText}
                    onChange={(e) => setVibeText(e.target.value)}
                    placeholder="Or describe any custom room (e.g. Farewell party, 60 people, Punjabi + Bollywood)..."
                    className="w-full rounded-2xl border border-white/12 bg-black/50 px-4 py-3 text-sm text-[#f6f6fb] placeholder:text-[#8a8aa3] focus:border-white/40 focus:outline-none sm:text-base"
                  />
                  <button
                    type="button"
                    onClick={() => launchPlay(vibeText)}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-sm font-extrabold uppercase text-[#07070b] transition-transform duration-150 hover:scale-[1.02] sm:text-base"
                    style={{ backgroundColor: activeTheme.accent }}
                  >
                    Start the aux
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
                      Resume last set: {resumeSet.setName} (#
                      {resumeSet.currentIndex + 1})
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          ) : step === "languages" ? (
            <motion.div
              key="step-languages"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              <button
                type="button"
                onClick={() => setStep("function")}
                className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-[#d4d4e4] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>

              <h1 className="mt-4 font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-[#f6f6fb] sm:text-7xl">
                WHAT ARE WE PLAYING?
              </h1>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                <p className="text-base text-[#d4d4e4]">
                  Pick every language the crowd wants.
                </p>
                <button
                  type="button"
                  onClick={() => setStep("function")}
                  className="rounded-full border px-3 py-1 font-mono text-xs font-bold uppercase"
                  style={{
                    borderColor: activeTheme.accent,
                    color: activeTheme.accent,
                  }}
                >
                  {activeTheme.label} · CHANGE
                </button>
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
                      whileTap={{ scale: 0.98 }}
                      onClick={() => toggleLang(langOpt.id)}
                      className="rounded-2xl border p-5 text-left transition-colors"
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
                      <div className="font-display text-2xl font-extrabold uppercase">
                        {langOpt.label}
                      </div>
                      <div
                        className={`mt-1 font-mono text-xs ${
                          active ? "text-[#07070b]/80" : "text-[#b8b8cc]"
                        }`}
                      >
                        {count} songs ready
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-7 flex items-center justify-between gap-4">
                <Link
                  href="/songs"
                  className="font-mono text-xs text-[#d4d4e4] underline hover:text-white"
                >
                  Browse all 21 Party Song Lists
                </Link>

                <button
                  type="button"
                  data-testid="wizard-next-btn"
                  onClick={() => setStep("mix")}
                  className="inline-flex items-center gap-2 rounded-2xl px-8 py-4 font-display text-lg font-extrabold uppercase text-[#07070b] shadow-xl transition-transform duration-150 hover:scale-[1.03]"
                  style={{ backgroundColor: activeTheme.accent }}
                >
                  NEXT: FLOW &amp; MIX
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="step-mix"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              <button
                type="button"
                onClick={() => setStep("languages")}
                className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-[#d4d4e4] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Languages
              </button>

              <h1 className="mt-4 font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-[#f6f6fb] sm:text-7xl">
                DIAL IN THE DJ BOOTH.
              </h1>
              <p className="mt-2 text-base text-[#d4d4e4]">
                CueClub will compose a custom 30-track set matching every single
                choice below.
              </p>

              {/* Era / Crowd Mix */}
              <div className="mt-7">
                <p className="font-mono text-xs uppercase tracking-widest text-[#d4d4e4]">
                  1. Crowd Taste &amp; Era
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-4">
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

              {/* Night Energy Flow */}
              <div className="mt-6">
                <p className="font-mono text-xs uppercase tracking-widest text-[#d4d4e4]">
                  2. Night Energy Trajectory
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-4">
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
                        <p className="font-display text-base font-extrabold uppercase">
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

              {/* DJ Transition & Cut Pacing */}
              <div className="mt-6 grid gap-4 rounded-2xl border border-white/15 bg-black/40 p-5 sm:grid-cols-2">
                <div>
                  <p className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-[#d4d4e4]">
                    <Sliders className="h-3.5 w-3.5" />
                    3. Mixing Style
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {(
                      [
                        { id: "pro-blend", label: "Pro Blend (8s)" },
                        { id: "drop-swap", label: "Drop Swap (4s)" },
                        { id: "beat-cut", label: "Beat-Cut (Bar)" },
                      ] as readonly { id: TransitionType; label: string }[]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedTransition(m.id)}
                        className={`rounded-full border px-3.5 py-1.5 font-mono text-xs font-bold ${
                          selectedTransition === m.id
                            ? "border-transparent text-[#07070b]"
                            : "border-white/15 bg-white/5 text-[#d4d4e4]"
                        }`}
                        style={
                          selectedTransition === m.id
                            ? { backgroundColor: activeTheme.accent }
                            : undefined
                        }
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-[#d4d4e4]">
                    4. Song Hook Cut Length
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {(
                      [
                        { id: "tight", label: "Tight Drops (24s)" },
                        { id: "club", label: "Club Phrases (32s)" },
                        { id: "standard", label: "Full Hooks (45s)" },
                      ] as readonly { id: CutMode; label: string }[]
                    ).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCut(c.id)}
                        className={`rounded-full border px-3.5 py-1.5 font-mono text-xs font-bold ${
                          selectedCut === c.id
                            ? "border-transparent text-[#07070b]"
                            : "border-white/15 bg-white/5 text-[#d4d4e4]"
                        }`}
                        style={
                          selectedCut === c.id
                            ? { backgroundColor: activeTheme.accent }
                            : undefined
                        }
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
                <div className="rounded-full border border-white/15 bg-black/40 px-4 py-2 font-mono text-xs text-[#f6f6fb]">
                  {activeTheme.label} ·{" "}
                  {selectedLangs.map((l) => l.toUpperCase()).join(" + ")} ·{" "}
                  {selectedEra.toUpperCase()} · {selectedTrajectory.label}
                </div>

                <button
                  type="button"
                  data-testid="wizard-launch-btn"
                  onClick={() => launchPlay()}
                  className="inline-flex items-center gap-2 rounded-2xl px-8 py-4 font-display text-lg font-extrabold uppercase text-[#07070b] shadow-xl transition-transform duration-150 hover:scale-[1.03]"
                  style={{ backgroundColor: activeTheme.accent }}
                >
                  BUILD &amp; DROP SET
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
