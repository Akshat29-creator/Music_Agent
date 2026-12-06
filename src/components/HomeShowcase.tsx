"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Disc3,
  QrCode,
  Radio,
  Sparkles,
  Volume2,
  Wand2,
} from "lucide-react";
import { AmbientMoodBackdrop } from "@/components/AmbientMoodBackdrop";
import type { CatalogStats } from "@/lib/db/catalog-repo";
import { ALL_MOOD_THEMES, type MoodTheme } from "@/lib/themes/mood-themes";
import {
  getMoodShowcaseImage,
  SHOWCASE_WORLDS,
} from "@/lib/themes/wizard-options";

interface HomeShowcaseProps {
  readonly catalogStats: CatalogStats;
}

const PREVIEW_EQ_BARS = [
  0, 0.14, 0.28, 0.08, 0.22, 0.04, 0.18, 0.3, 0.1, 0.24, 0.06, 0.2,
] as const;

export function HomeShowcase({ catalogStats }: HomeShowcaseProps) {
  const [activeTheme, setActiveTheme] = useState<MoodTheme>(ALL_MOOD_THEMES[0]!);

  useEffect(() => {
    document.documentElement.style.setProperty("--accent-energy", activeTheme.accent);
    document.documentElement.style.setProperty(
      "--accent-energy-glow",
      activeTheme.accentGlow
    );
  }, [activeTheme]);

  const activeImage = getMoodShowcaseImage(activeTheme.id);

  return (
    <div
      data-testid="home-showcase-root"
      data-mood={activeTheme.id}
      data-visual-variant={activeTheme.visualVariant}
      className="relative overflow-hidden"
    >
      <AmbientMoodBackdrop theme={activeTheme} />

      <div className="relative z-10">
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-7 sm:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-black/50 backdrop-blur">
              <Disc3
                className="animate-vinyl-spin h-5 w-5 will-change-transform"
                style={{ color: activeTheme.accent }}
              />
            </div>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#f6f6fb]">
              CUECLUB
            </span>
          </div>

          <nav aria-label="Primary" className="flex items-center gap-3">
            <Link
              href="/songs"
              data-testid="party-song-lists-link"
              className="rounded-full border border-white/15 bg-black/40 px-3.5 py-1.5 font-mono text-xs font-medium text-[#f6f6fb] backdrop-blur hover:border-white/35"
            >
              Song lists ({catalogStats.total})
            </Link>
            <span className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1 font-mono text-xs text-[#b8b8cc] md:inline-flex">
              <Radio
                className="h-3.5 w-3.5"
                style={{ color: activeTheme.accent }}
              />
              Pro AI DJ
            </span>
            <Link
              href={`/play?mood=${encodeURIComponent(activeTheme.id)}&lane=${encodeURIComponent(activeTheme.lane)}`}
              className="rounded-full px-4 py-1.5 text-sm font-bold text-[#07070b] transition-transform duration-150 hover:scale-[1.03]"
              style={{ backgroundColor: activeTheme.accent }}
            >
              Launch Deck
            </Link>
          </nav>
        </header>

        {/* Split Hero Showcase */}
        <section className="mx-auto max-w-6xl px-5 pb-14 pt-10 sm:px-8 lg:pt-14">
          <div className="grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr]">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <div
                className="inline-flex items-center gap-2 rounded-full border bg-black/45 px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.18em] text-[#f6f6fb] backdrop-blur"
                style={{ borderColor: activeTheme.cardBorder }}
              >
                <Sparkles
                  className="h-3.5 w-3.5"
                  style={{ color: activeTheme.accent }}
                />
                {catalogStats.total}+ Songs · 12 Live Party Lighting Worlds
              </div>

              <h1 className="mt-5 font-display text-4xl font-extrabold uppercase leading-[0.94] tracking-tight text-[#f6f6fb] sm:text-6xl">
                YOUR PARTY.
                <br />
                <span style={{ color: activeTheme.accent }}>
                  ENGINEERED LIVE.
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#d4d4e4]">
                Every track drops cleanly on its chorus hook, glides seamlessly
                on dual harmonic decks, transforms the entire room with animated
                celebration lighting &amp; stage decor, and lets every guest send
                requests by QR.
              </p>

              {/* Interactive Live Party Lighting & Obstacles Preview Switcher */}
              <div className="mt-6">
                <p className="font-mono text-[11px] uppercase tracking-widest text-[#b8b8cc]">
                  Tap Any Party Vibe to Transform Lighting &amp; Stage Props:
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {ALL_MOOD_THEMES.slice(0, 8).map((theme) => {
                    const isSelected = theme.id === activeTheme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        data-testid={`showcase-preview-${theme.id}`}
                        onClick={() => setActiveTheme(theme)}
                        className={`rounded-full border px-3 py-1.5 font-mono text-[11px] font-bold uppercase transition-all ${
                          isSelected
                            ? "scale-[1.04] border-transparent text-[#07070b]"
                            : "border-white/15 bg-black/45 text-[#d4d4e4] hover:border-white/40"
                        }`}
                        style={
                          isSelected
                            ? {
                                backgroundColor: theme.accent,
                                boxShadow: `0 0 20px ${theme.accentGlow}`,
                              }
                            : undefined
                        }
                      >
                        {theme.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary CTA -> Dedicated Vibe Wizard Flow */}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href={`/plan?mood=${encodeURIComponent(activeTheme.id)}`}
                  data-testid="start-selection-btn"
                  className="group relative inline-flex items-center gap-3 overflow-hidden rounded-2xl px-8 py-4 font-display text-lg font-extrabold uppercase text-[#07070b] shadow-2xl transition-transform duration-150 hover:scale-[1.03]"
                  style={{
                    backgroundColor: activeTheme.accent,
                    boxShadow: `0 12px 36px ${activeTheme.accentGlow}`,
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="animate-shimmer-sweep pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent will-change-transform"
                  />
                  <Wand2 className="relative z-10 h-5 w-5" />
                  <span className="relative z-10">START VIBE SELECTION</span>
                  <ArrowRight className="relative z-10 h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Link>

                <Link
                  href={`/play?mood=${encodeURIComponent(activeTheme.id)}&lane=${encodeURIComponent(activeTheme.lane)}`}
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-black/50 px-6 py-4 font-display text-base font-bold uppercase text-[#f6f6fb] backdrop-blur transition-colors hover:border-white/45"
                >
                  Open Live Deck
                </Link>
              </div>
            </motion.div>

            {/* Framed Visual Party Spotlight Stage */}
            <motion.div
              key={activeTheme.id}
              initial={{ opacity: 0.4, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="relative overflow-hidden rounded-3xl border p-3 backdrop-blur-xl shadow-2xl"
              style={{
                background: activeTheme.panelBg,
                borderColor: activeTheme.cardBorder,
                boxShadow: `0 20px 60px ${activeTheme.accentGlow}`,
              }}
            >
              <div className="relative overflow-hidden rounded-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeImage}
                  alt={`${activeTheme.label} animated lighting and celebration stage`}
                  className="h-72 w-full object-cover transition-transform duration-700 hover:scale-105 sm:h-88"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#07070b] via-[#07070b]/30 to-transparent"
                />
                <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <span
                      className="inline-block rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#07070b]"
                      style={{ backgroundColor: activeTheme.accent }}
                    >
                      {activeTheme.ornamentLabel}
                    </span>
                    <h2 className="mt-2 font-display text-2xl font-extrabold uppercase text-[#f6f6fb]">
                      {activeTheme.label} MODE
                    </h2>
                    <p className="text-xs text-[#d4d4e4]">
                      {activeTheme.cutStrategyLabel}
                    </p>
                  </div>

                  {/* Live animated EQ bars inside preview card */}
                  <div
                    aria-hidden="true"
                    className="flex h-8 items-end gap-1 rounded-xl border border-white/15 bg-black/55 px-3 py-1.5 backdrop-blur"
                  >
                    {PREVIEW_EQ_BARS.map((d, idx) => (
                      <span
                        key={idx}
                        className="animate-eq-bar w-1.5 origin-bottom rounded-full will-change-transform"
                        style={{
                          height: "100%",
                          animationDelay: `${d}s`,
                          backgroundColor:
                            idx % 2 === 1
                              ? activeTheme.secondaryAccent
                              : activeTheme.accent,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
                <div className="rounded-xl border border-white/10 bg-black/40 p-2.5">
                  <p className="font-bold text-[#f6f6fb]">
                    {catalogStats.total}+
                  </p>
                  <p className="text-[10px] text-[#9c9cb4]">Tracks Ready</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/40 p-2.5">
                  <p className="font-bold text-[#f6f6fb]">8 Languages</p>
                  <p className="text-[10px] text-[#9c9cb4]">Hindi to EDM</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/40 p-2.5">
                  <p className="font-bold text-[#f6f6fb]">Zero Login</p>
                  <p className="text-[10px] text-[#9c9cb4]">QR Crowd Booth</p>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 4 Celebration Worlds Image Showcase */}
        <section
          aria-label="Celebration party worlds showcase"
          className="mx-auto max-w-6xl px-5 pb-12 sm:px-8"
        >
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p
                className="font-mono text-xs uppercase tracking-[0.2em]"
                style={{ color: activeTheme.accent }}
              >
                Every Event Gets Its Own Stage
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold uppercase text-[#f6f6fb] sm:text-3xl">
                Pick Your Party World
              </h2>
            </div>
            <Link
              href="/plan"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#f6f6fb] underline decoration-white/30 hover:decoration-white"
            >
              View All 12 Vibes →
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SHOWCASE_WORLDS.map((world) => (
              <Link
                key={world.moodId}
                href={`/plan/languages?mood=${encodeURIComponent(world.moodId)}`}
                className="group relative overflow-hidden rounded-3xl border border-white/15 bg-black/50 backdrop-blur transition-transform duration-300 hover:-translate-y-1.5"
              >
                <div className="relative h-48 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={world.image}
                    alt={world.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#07070b] via-[#07070b]/35 to-transparent"
                  />
                  <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-black/65 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#f6f6fb] backdrop-blur">
                    {world.tag}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="font-display text-lg font-extrabold text-[#f6f6fb]">
                    {world.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#b8b8cc]">
                    {world.desc}
                  </p>
                  <p
                    className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase"
                    style={{ color: activeTheme.accent }}
                  >
                    Enter {world.moodId} Flow <ArrowRight className="h-3 w-3" />
                  </p>
                </div>
              </Link>
            ))}
          </div>

          {/* Interactive Crowd & Audio Highlight Bar */}
          <div
            className="mt-8 grid gap-4 rounded-3xl border p-5 backdrop-blur-md sm:grid-cols-2"
            style={{
              background: activeTheme.panelBg,
              borderColor: activeTheme.cardBorder,
            }}
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-black/45">
                <Volume2
                  className="h-5 w-5"
                  style={{ color: activeTheme.accent }}
                />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#f6f6fb]">
                  Automatic Chorus Cutting &amp; Equal-Power Blends
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#b8b8cc]">
                  No manual trimming needed — Pro-Blend &amp; Drop-Swap align
                  every incoming song straight to its 4/4 chorus drop.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-black/45">
                <QrCode
                  className="h-5 w-5"
                  style={{ color: activeTheme.secondaryAccent }}
                />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#f6f6fb]">
                  Live Crowd QR Booth (Hindi &amp; 7+ Languages)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#b8b8cc]">
                  Guests scan your room QR code, filter all 1,184+ tracks by
                  Hindi, Punjabi, Marathi, or English, and send dedications.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
