"use client";

import { useCallback, useEffect, useState } from "react";
import { Flame, Heart, Sparkles } from "lucide-react";
import type { SavedSet } from "@/lib/db/sets-repo";
import { getEnergyAccent } from "@/lib/design-tokens";

interface PartyScreenClientProps {
  readonly slug: string;
  readonly initialSet: SavedSet | null;
  readonly qrDataUrl: string;
  readonly crowdUrl: string;
}

export function PartyScreenClient({
  slug,
  initialSet,
  qrDataUrl,
  crowdUrl,
}: PartyScreenClientProps) {
  const [setState, setSetState] = useState<SavedSet | null>(initialSet);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(`/api/sets/${encodeURIComponent(slug)}`);
      if (!res.ok) return;
      const data = (await res.json()) as { set: SavedSet };
      if (data.set) setSetState(data.set);
    } catch {
      // Ignore transient errors
    }
  }, [slug]);

  useEffect(() => {
    const timer = setInterval(() => void poll(), 3000);
    return () => clearInterval(timer);
  }, [poll]);

  const nowTrack =
    setState?.tracks[setState.currentIndex] ?? setState?.tracks[0] ?? null;
  const nextTrack =
    setState && setState.tracks.length > 1
      ? setState.tracks[(setState.currentIndex + 1) % setState.tracks.length] ??
        null
      : null;

  const accent = getEnergyAccent(nowTrack?.energy ?? 8);

  return (
    <main
      className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#07070b] p-8 sm:p-14"
      style={{
        backgroundImage: `radial-gradient(circle at 25% 25%, ${accent.glow}, transparent 55%)`,
      }}
    >
      <header className="flex items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <Sparkles className="h-6 w-6" style={{ color: accent.primary }} />
          <span className="font-display text-2xl font-extrabold tracking-tight text-[#f6f6fb]">
            CueClub · {setState?.name ?? "Party Screen"}
          </span>
        </div>

        <div
          data-testid="party-fire-counter"
          className="inline-flex items-center gap-2.5 rounded-full border border-amber-400/50 bg-amber-500/15 px-6 py-2.5 font-mono text-xl font-bold text-amber-200"
        >
          <Flame className="h-6 w-6 text-amber-400" />
          <span>{setState?.fireCount ?? 0}</span>
        </div>
      </header>

      <section className="my-auto grid items-center gap-10 lg:grid-cols-[360px_1fr]">
        <div className="mx-auto h-72 w-72 overflow-hidden rounded-[2rem] border-2 border-white/20 bg-[#161624] shadow-2xl sm:h-88 sm:w-88">
          {nowTrack ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`https://i.ytimg.com/vi/${nowTrack.ytId}/hqdefault.jpg`}
              alt={`${nowTrack.title} album art`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-display text-4xl font-bold text-[#f6f6fb]">
              CC
            </div>
          )}
        </div>

        <div className="space-y-5">
          <p
            className="font-mono text-sm uppercase tracking-[0.28em]"
            style={{ color: accent.primary }}
          >
            Now Playing · {nowTrack?.bpm ?? 110} BPM ·{" "}
            {nowTrack?.camelotKey ?? "8A"}
          </p>
          <h1 className="font-display text-5xl font-extrabold leading-none tracking-tight text-[#f6f6fb] sm:text-7xl">
            {nowTrack?.title ?? "Waiting for host..."}
          </h1>
          <p className="text-2xl text-[#b8b8cc] sm:text-3xl">
            {nowTrack?.artist ?? "CueClub Live"}
          </p>

          {setState?.dedication && (
            <div
              data-testid="party-dedication"
              className="inline-flex items-center gap-3 rounded-2xl border border-rose-400/50 bg-rose-500/20 px-5 py-3 text-lg font-semibold text-rose-100"
            >
              <Heart className="h-5 w-5 text-rose-400" />
              Dedicated to {setState.dedication.to}
            </div>
          )}

          {nextTrack && (
            <div className="pt-4">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#8a8aa3]">
                Up Next
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#f6f6fb]">
                {nextTrack.title} —{" "}
                <span className="font-sans font-normal text-[#b8b8cc]">
                  {nextTrack.artist}
                </span>
              </p>
            </div>
          )}
        </div>
      </section>

      <footer className="flex flex-wrap items-end justify-between gap-6">
        <p className="font-mono text-sm text-[#b8b8cc]">
          Scan to request songs, upvote &amp; tap fire · {crowdUrl}
        </p>

        <div className="flex items-center gap-4 rounded-3xl border border-white/15 bg-[#0e0e16] p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrDataUrl}
            alt="Scan QR to request songs"
            className="h-28 w-28 rounded-xl"
          />
        </div>
      </footer>
    </main>
  );
}
