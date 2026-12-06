"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Check,
  Flame,
  Languages,
  Music2,
  Send,
  SkipForward,
  Sparkles,
  ThumbsUp,
} from "lucide-react";
import { AmbientMoodBackdrop } from "@/components/AmbientMoodBackdrop";
import type { CatalogTrack } from "@/lib/catalog/seed-importer";
import type { CrowdRequest, SavedSet } from "@/lib/db/sets-repo";
import { triggerHaptic } from "@/lib/haptics";
import {
  ALL_MOOD_THEMES,
  LANGUAGE_OPTIONS,
  resolveMoodTheme,
} from "@/lib/themes/mood-themes";

interface CrowdGuestClientProps {
  readonly slug: string;
  readonly initialSet: SavedSet | null;
  readonly initialRequests: readonly CrowdRequest[];
  readonly catalog: readonly CatalogTrack[];
  readonly initialMoodId?: string;
}

const VIBE_FILTERS = [
  { id: "all", label: "All Songs" },
  { id: "mehendi", label: "Mehendi" },
  { id: "haldi", label: "Haldi" },
  { id: "sangeet", label: "Sangeet" },
  { id: "baraat", label: "Baraat" },
  { id: "party", label: "Party & Dance" },
  { id: "retro", label: "90s Retro" },
  { id: "chill-dinner", label: "Chill & Sufi" },
] as const;

export function CrowdGuestClient({
  slug,
  initialSet,
  initialRequests,
  catalog,
  initialMoodId,
}: CrowdGuestClientProps) {
  const [setState, setSetState] = useState<SavedSet | null>(initialSet);
  const [requests, setRequests] = useState<readonly CrowdRequest[]>(
    initialRequests
  );
  const [search, setSearch] = useState("");
  const [selectedLang, setSelectedLang] = useState<string>("all");
  const [selectedVibe, setSelectedVibe] = useState<string>("all");
  const [selectedMoodOverride, setSelectedMoodOverride] = useState<string | null>(
    null
  );
  const [visibleLimit, setVisibleLimit] = useState<number>(120);
  const [requestedIds, setRequestedIds] = useState<Record<string, boolean>>({});
  const [guestName, setGuestName] = useState("");
  const [dedication, setDedication] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const activeMood = useMemo(
    () =>
      resolveMoodTheme(
        selectedMoodOverride ?? initialMoodId ?? setState?.lane ?? "house-party"
      ),
    [initialMoodId, selectedMoodOverride, setState?.lane]
  );

  useEffect(() => {
    document.documentElement.style.setProperty("--accent-energy", activeMood.accent);
    document.documentElement.style.setProperty(
      "--accent-energy-glow",
      activeMood.accentGlow
    );
  }, [activeMood]);

  const refreshInFlightRef = useRef(false);
  const lastSnapshotSigRef = useRef("");

  const refreshCrowd = useCallback(
    async (force = false) => {
      if (refreshInFlightRef.current) return;
      if (
        !force &&
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      ) {
        return;
      }
      refreshInFlightRef.current = true;
      try {
        const res = await fetch(`/api/crowd?slug=${encodeURIComponent(slug)}`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          set: SavedSet | null;
          requests: CrowdRequest[];
        };
        const nextSig = `${data.set?.currentIndex ?? -1}:${data.set?.fireCount ?? 0}:${
          data.set?.skipVotes ?? 0
        }:${(data.requests ?? []).map((r) => `${r.id}:${r.status}:${r.votes}`).join("|")}`;
        if (nextSig === lastSnapshotSigRef.current) return;
        lastSnapshotSigRef.current = nextSig;
        if (data.set) setSetState(data.set);
        if (data.requests) setRequests(data.requests);
      } catch {
        // Ignore transient network errors
      } finally {
        refreshInFlightRef.current = false;
      }
    },
    [slug]
  );

  useEffect(() => {
    const timer = setInterval(() => void refreshCrowd(false), 5000);
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void refreshCrowd(true);
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!sbUrl || !sbKey) {
      return () => {
        clearInterval(timer);
        document.removeEventListener("visibilitychange", onVisible);
      };
    }

    const client = createClient(sbUrl, sbKey);
    const channel = client
      .channel(`crowd-${slug}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "requests" },
        () => void refreshCrowd(true)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sets" },
        () => void refreshCrowd(true)
      )
      .subscribe();

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      void client.removeChannel(channel);
    };
  }, [refreshCrowd, slug]);

  const languageCounts = useMemo(() => {
    const counts: Record<string, number> = { all: catalog.length };
    for (const opt of LANGUAGE_OPTIONS) {
      counts[opt.id] = 0;
    }
    for (const track of catalog) {
      const key = track.lang.toLowerCase();
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }, [catalog]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((t) => {
      if (selectedLang !== "all" && t.lang.toLowerCase() !== selectedLang) {
        return false;
      }
      if (
        selectedVibe !== "all" &&
        !t.moods.includes(selectedVibe) &&
        !t.tags.includes(selectedVibe)
      ) {
        return false;
      }
      if (!q) return true;
      return `${t.title} ${t.artist} ${t.lang} ${t.moods.join(" ")} ${t.tags.join(" ")}`
        .toLowerCase()
        .includes(q);
    });
  }, [catalog, search, selectedLang, selectedVibe]);

  const visibleTracks = useMemo(
    () => filteredCatalog.slice(0, visibleLimit),
    [filteredCatalog, visibleLimit]
  );

  const nowPlaying =
    setState?.tracks[setState.currentIndex] ?? setState?.tracks[0] ?? null;

  const sendAction = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/crowd", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, slug }),
    });
    if (res.ok) {
      await refreshCrowd(true);
    }
  };

  return (
    <main
      data-testid="crowd-guest-root"
      data-mood={activeMood.id}
      data-visual-variant={activeMood.visualVariant}
      className="relative mx-auto max-w-3xl px-4 py-7 sm:px-6"
    >
      <AmbientMoodBackdrop theme={activeMood} />
      <div className="relative z-10">
      <header
        className="rounded-3xl border p-5 backdrop-blur-md transition-colors duration-500 sm:p-6"
        style={{
          background: activeMood.panelBg,
          borderColor: activeMood.cardBorder,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p
            className="font-mono text-xs font-bold uppercase tracking-[0.2em]"
            style={{ color: activeMood.accent }}
          >
            {activeMood.label} · {activeMood.ornamentLabel} · #{slug}
          </p>
          <select
            aria-label="Preview celebration vibe theme"
            data-testid="crowd-theme-switcher"
            value={activeMood.id}
            onChange={(e) => setSelectedMoodOverride(e.target.value)}
            className="rounded-full border border-white/15 bg-black/40 px-3 py-1 font-mono text-[11px] text-[#f6f6fb]"
          >
            {ALL_MOOD_THEMES.map((m) => (
              <option key={m.id} value={m.id} className="bg-[#0e0e16]">
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <h1 className="mt-2 font-display text-2xl font-extrabold text-[#f6f6fb] sm:text-3xl">
          {setState?.name ?? `${activeMood.label} Live Floor`}
        </h1>

        {nowPlaying && (
          <div
            className="mt-4 flex items-center justify-between gap-3 rounded-2xl border p-4"
            style={{
              background: activeMood.panelSurface,
              borderColor: activeMood.cardBorder,
            }}
          >
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#b8b8cc]">
                Now Playing on Stage
              </p>
              <p className="truncate font-display text-lg font-bold text-[#f6f6fb]">
                {nowPlaying.title}
              </p>
              <p className="truncate text-xs text-[#d4d4e4]">
                {nowPlaying.artist}
              </p>
            </div>
            <Music2
              className="h-7 w-7 shrink-0"
              style={{ color: activeMood.accent }}
            />
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            data-testid="crowd-fire-btn"
            onClick={() => {
              triggerHaptic(24);
              void sendAction({ action: "fire" });
            }}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/15 py-3 font-mono text-sm font-bold text-amber-200 active:scale-[0.97]"
          >
            <Flame className="h-4 w-4 text-amber-400" />
            Fire ({setState?.fireCount ?? 0})
          </button>

          <button
            type="button"
            data-testid="crowd-skip-vote-btn"
            onClick={() => {
              triggerHaptic(18);
              void sendAction({ action: "skip_vote" });
            }}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-black/30 py-3 font-mono text-sm font-semibold text-[#f6f6fb] active:scale-[0.97]"
          >
            <SkipForward className="h-4 w-4" />
            Skip Vote ({setState?.skipVotes ?? 0})
          </button>
        </div>
      </header>

      {/* Request Any Song (Full Multilingual Library + YouTube Search) */}
      <section
        className="mt-6 rounded-3xl border p-5 backdrop-blur-md transition-colors duration-500 sm:p-6"
        style={{
          background: activeMood.panelBg,
          borderColor: activeMood.cardBorder,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#f6f6fb]">
            Request a Song (No Signup)
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3 py-1 font-mono text-[11px] text-[#d4d4e4]">
            <Languages className="h-3.5 w-3.5" style={{ color: activeMood.accent }} />
            {catalog.length} Total DJ Songs Ready
          </span>
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <input
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Your name (optional)"
            aria-label="Your name"
            className="rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-[#f6f6fb] placeholder:text-[#8a8aa3]"
          />
          <input
            type="text"
            value={dedication}
            onChange={(e) => setDedication(e.target.value)}
            placeholder="Dedication (e.g. For Rahul & Ananya!)"
            aria-label="Dedication message"
            className="rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-[#f6f6fb] placeholder:text-[#8a8aa3]"
          />
        </div>

        {/* Language Selector Pills */}
        <div
          aria-label="Filter songs by language"
          className="mt-4 flex flex-wrap gap-1.5"
        >
          <button
            type="button"
            data-testid="crowd-lang-all"
            onClick={() => {
              setSelectedLang("all");
              setVisibleLimit(120);
            }}
            className={`rounded-full border px-3 py-1 font-mono text-[11px] font-bold uppercase transition-colors ${
              selectedLang === "all"
                ? "border-transparent text-[#07070b]"
                : "border-white/15 bg-black/35 text-[#d4d4e4] hover:border-white/35"
            }`}
            style={
              selectedLang === "all"
                ? { backgroundColor: activeMood.accent }
                : undefined
            }
          >
            ALL ({languageCounts.all})
          </button>
          {LANGUAGE_OPTIONS.map((langOpt) => {
            const count = languageCounts[langOpt.id] ?? 0;
            const active = selectedLang === langOpt.id;
            return (
              <button
                key={langOpt.id}
                type="button"
                data-testid={`crowd-lang-${langOpt.id}`}
                onClick={() => {
                  setSelectedLang(langOpt.id);
                  setVisibleLimit(120);
                }}
                className={`rounded-full border px-3 py-1 font-mono text-[11px] font-bold uppercase transition-colors ${
                  active
                    ? "border-transparent text-[#07070b]"
                    : "border-white/15 bg-black/35 text-[#d4d4e4] hover:border-white/35"
                }`}
                style={active ? { backgroundColor: activeMood.accent } : undefined}
              >
                {langOpt.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Vibe / Occasion Filter Chips */}
        <div
          aria-label="Filter songs by vibe"
          className="mt-2.5 flex flex-wrap gap-1.5"
        >
          {VIBE_FILTERS.map((vibe) => {
            const active = selectedVibe === vibe.id;
            return (
              <button
                key={vibe.id}
                type="button"
                data-testid={`crowd-vibe-${vibe.id}`}
                onClick={() => {
                  setSelectedVibe(vibe.id);
                  setVisibleLimit(120);
                }}
                className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase transition-colors ${
                  active
                    ? "border-white/40 bg-white/15 text-[#f6f6fb]"
                    : "border-white/10 bg-black/25 text-[#9c9cb4] hover:text-[#f6f6fb]"
                }`}
              >
                {vibe.label}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="search"
            data-testid="crowd-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search any song, artist, language, or type a custom song..."
            aria-label="Search songs to request"
            className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-[#f6f6fb] placeholder:text-[#8a8aa3]"
          />
          {search.trim().length >= 2 && (
            <button
              type="button"
              data-testid="custom-crowd-request-btn"
              disabled={busyId === "custom"}
              onClick={async () => {
                setBusyId("custom");
                await sendAction({
                  action: "custom_request",
                  query: search.trim(),
                  guestName: guestName || "Guest",
                  dedication: dedication || null,
                });
                setNotice(`Sent "${search.trim()}" to the DJ!`);
                setSearch("");
                setDedication("");
                setBusyId(null);
              }}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-[#07070b]"
              style={{ backgroundColor: activeMood.accent }}
            >
              <Send className="h-3.5 w-3.5" />
              Send &ldquo;{search.trim().slice(0, 18)}&rdquo;
            </button>
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <p
            data-testid="crowd-catalog-summary"
            className="font-mono text-[11px] text-[#b8b8cc]"
          >
            Showing {visibleTracks.length} of {filteredCatalog.length} matching songs
          </p>
          {notice && (
            <p className="font-mono text-xs font-semibold" style={{ color: activeMood.accent }}>
              {notice}
            </p>
          )}
        </div>

        <ul
          data-testid="crowd-catalog-list"
          className="mt-3 max-h-[30rem] space-y-2 overflow-y-auto pr-1"
        >
          {visibleTracks.map((track) => {
            const wasRequested = Boolean(requestedIds[track.id]);
            return (
              <li
                key={track.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/35 px-3.5 py-2.5 transition-colors hover:border-white/25"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://i.ytimg.com/vi/${track.ytId}/default.jpg`}
                    alt=""
                    className="h-11 w-11 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#f6f6fb]">
                      {track.title}
                    </p>
                    <p className="truncate text-xs text-[#b8b8cc]">
                      {track.artist} · {track.lang.toUpperCase()} · {track.bpm} BPM · ⚡{" "}
                      {track.energy}/10
                    </p>
                    {track.hook.source !== "fallback" && (
                      <span className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] text-emerald-300">
                        <Sparkles className="h-2.5 w-2.5" />
                        Chorus Cue Ready ({track.hook.startSec}s)
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid={`request-track-${track.id}`}
                  disabled={busyId === track.id}
                  onClick={async () => {
                    setBusyId(track.id);
                    await sendAction({
                      action: "request",
                      trackId: track.id,
                      guestName: guestName || "Guest",
                      dedication: dedication || null,
                    });
                    setRequestedIds((prev) => ({ ...prev, [track.id]: true }));
                    setNotice(`Requested "${track.title}"!`);
                    setDedication("");
                    setBusyId(null);
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-[#07070b] transition-transform active:scale-95"
                  style={{
                    backgroundColor: wasRequested ? "#34d399" : activeMood.accent,
                  }}
                >
                  {wasRequested ? (
                    <>
                      <Check className="h-3 w-3" />
                      Sent
                    </>
                  ) : (
                    <>
                      <Send className="h-3 w-3" />
                      Request
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        {visibleTracks.length < filteredCatalog.length && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              data-testid="crowd-load-more-btn"
              onClick={() => setVisibleLimit((n) => n + 180)}
              className="rounded-full border border-white/20 bg-white/10 px-4 py-1.5 font-mono text-xs font-semibold text-[#f6f6fb] hover:bg-white/15"
            >
              Load 180 More
            </button>
            <button
              type="button"
              data-testid="crowd-show-all-btn"
              onClick={() => setVisibleLimit(filteredCatalog.length)}
              className="rounded-full border border-white/20 bg-black/40 px-4 py-1.5 font-mono text-xs font-semibold text-[#f6f6fb] hover:border-white/40"
              style={{ borderColor: activeMood.cardBorder }}
            >
              Show All ({filteredCatalog.length} Songs)
            </button>
          </div>
        )}
      </section>

      {/* Upvote Live Crowd Queue */}
      <section
        className="mt-6 rounded-3xl border p-5 backdrop-blur-md transition-colors duration-500 sm:p-6"
        style={{
          background: activeMood.panelBg,
          borderColor: activeMood.cardBorder,
        }}
      >
        <h2 className="font-display text-lg font-bold text-[#f6f6fb]">
          Crowd Requests ({requests.length})
        </h2>
        <ul data-testid="crowd-request-list" className="mt-3 space-y-2">
          {requests.length === 0 ? (
            <li className="text-xs text-[#9c9cb4]">
              No requests yet — pick any Hindi, Punjabi, English, or regional track above!
            </li>
          ) : (
            requests.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/35 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#f6f6fb]">
                    {r.trackTitle} — {r.trackArtist}
                  </p>
                  <p className="text-xs text-[#b8b8cc]">
                    By {r.guestName}
                    {r.dedication ? ` · "${r.dedication}"` : ""} ·{" "}
                    <span className="uppercase">{r.status}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void sendAction({ action: "upvote", requestId: r.id })}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 font-mono text-xs text-[#f6f6fb]"
                >
                  <ThumbsUp
                    className="h-3.5 w-3.5"
                    style={{ color: activeMood.accent }}
                  />
                  {r.votes}
                </button>
              </li>
            ))
          )}
        </ul>
      </section>
      </div>
    </main>
  );
}
