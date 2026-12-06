"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  History,
  Play,
  RefreshCw,
  Save,
  Scissors,
  Square,
} from "lucide-react";
import type { CatalogTrack } from "@/lib/catalog/seed-importer";
import type { HookRecord } from "@/lib/hooks/hook-priority";
import { YouTubeProvider } from "@/lib/player/youtube-provider";

interface HookStudioClientProps {
  readonly initialTracks: readonly CatalogTrack[];
  readonly initialTrackId?: string;
}

const LANE_FILTERS = [
  { id: "all", label: "All Lanes" },
  { id: "punjabi:party", label: "Punjabi Party" },
  { id: "hindi:retro", label: "Hindi Retro" },
  { id: "diwali", label: "Diwali" },
  { id: "hindi:dance", label: "Hindi Dance" },
] as const;

export function HookStudioClient({
  initialTracks,
  initialTrackId,
}: HookStudioClientProps) {
  const [tracks, setTracks] = useState<readonly CatalogTrack[]>(initialTracks);
  const [lane, setLane] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (
      initialTrackId &&
      initialTracks.some((t) => t.id === initialTrackId)
    ) {
      return initialTrackId;
    }
    return initialTracks[0]?.id ?? "";
  });

  const selectedTrack = useMemo(
    () => tracks.find((t) => t.id === selectedId) ?? tracks[0] ?? null,
    [tracks, selectedId]
  );

  const [draftStart, setDraftStart] = useState<number>(
    selectedTrack?.hook.startSec ?? 30
  );
  const [draftEnd, setDraftEnd] = useState<number>(
    selectedTrack?.hook.endSec ?? 75
  );
  const [abMode, setAbMode] = useState<"new" | "old">("new");
  const [history, setHistory] = useState<readonly HookRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [statusNote, setStatusNote] = useState<string>(
    "Drag IN/OUT handles or fine-tune seconds, then preview or save."
  );

  const timelineRef = useRef<HTMLDivElement | null>(null);
  const draggingHandleRef = useRef<"in" | "out" | null>(null);
  const previewDeckARef = useRef<HTMLDivElement | null>(null);
  const providerRef = useRef<YouTubeProvider | null>(null);
  const previewStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const selectedTrackId = selectedTrack?.id ?? "";
  const selectedTrackHookKey = selectedTrack
    ? `${selectedTrack.id}:${selectedTrack.hook.version}:${selectedTrack.hook.startSec}:${selectedTrack.hook.endSec}`
    : "";

  // Sync draft handles & load hook history only when selected track ID or winning hook changes
  useEffect(() => {
    if (!selectedTrackId) return;
    const track = tracks.find((t) => t.id === selectedTrackId);
    if (!track) return;

    setDraftStart(track.hook.startSec);
    setDraftEnd(track.hook.endSec);
    setAbMode("new");

    let cancelled = false;
    fetch(`/api/hooks?trackId=${encodeURIComponent(track.id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { history?: HookRecord[] } | null) => {
        if (!cancelled && data?.history) {
          setHistory(data.history);
        }
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTrackHookKey]);

  // Mount single visible preview PlayerProvider (>= 200x113)
  useEffect(() => {
    const elA = previewDeckARef.current;
    if (!elA) return;

    let cancelled = false;
    const provider = new YouTubeProvider();
    providerRef.current = provider;
    void provider
      .init({ deckA: elA })
      .then(() => {
        if (!cancelled) setPreviewReady(true);
      })
      .catch(() => {
        if (!cancelled) setPreviewReady(false);
      });

    return () => {
      cancelled = true;
      if (previewStopTimerRef.current !== null) {
        clearTimeout(previewStopTimerRef.current);
      }
      provider.destroy();
      providerRef.current = null;
    };
  }, []);

  const refreshCatalog = async (nextLane = lane, nextSearch = search) => {
    const params = new URLSearchParams();
    if (nextLane && nextLane !== "all") params.set("lane", nextLane);
    if (nextSearch.trim()) params.set("search", nextSearch.trim());
    const res = await fetch(`/api/catalog?${params.toString()}`);
    if (!res.ok) return;
    const data = (await res.json()) as { tracks: CatalogTrack[] };
    setTracks(data.tracks);
  };

  const handleImportSeed = async () => {
    setImporting(true);
    try {
      const res = await fetch("/api/catalog/import", { method: "POST" });
      if (res.ok) {
        const summary = (await res.json()) as { importedCount: number };
        await refreshCatalog();
        setStatusNote(`Imported ${summary.importedCount} tracks from seed.csv`);
      }
    } finally {
      setImporting(false);
    }
  };

  const handlePointerMoveOnTimeline = (clientX: number) => {
    if (!draggingHandleRef.current || !timelineRef.current || !selectedTrack) {
      return;
    }
    const rect = timelineRef.current.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const sec = Math.round(ratio * selectedTrack.durationSec);

    if (draggingHandleRef.current === "in") {
      setDraftStart(Math.min(sec, draftEnd - 5));
    } else {
      setDraftEnd(Math.max(sec, draftStart + 5));
    }
  };

  const handlePreviewWindow = async () => {
    if (!selectedTrack || !providerRef.current) return;
    if (previewStopTimerRef.current !== null) {
      clearTimeout(previewStopTimerRef.current);
    }

    if (previewing) {
      await providerRef.current.stop("A");
      setPreviewing(false);
      return;
    }

    const activeWindow =
      abMode === "old"
        ? { start: selectedTrack.hook.startSec, end: selectedTrack.hook.endSec }
        : { start: draftStart, end: draftEnd };

    setPreviewing(true);
    setStatusNote(
      `Previewing ${abMode.toUpperCase()} cut: ${activeWindow.start}s -> ${activeWindow.end}s`
    );

    const cueRes = await providerRef.current.cue(
      "A",
      selectedTrack.ytId,
      activeWindow.start,
      selectedTrack.durationSec
    );
    if (cueRes.ok) {
      providerRef.current.setVolume("A", 1);
      await providerRef.current.play("A");
      const windowMs = Math.max(2000, (activeWindow.end - activeWindow.start) * 1000);
      previewStopTimerRef.current = setTimeout(() => {
        void providerRef.current?.pause("A");
        setPreviewing(false);
      }, windowMs);
    } else {
      setPreviewing(false);
      setStatusNote("Preview could not cue YouTube track (embed or ad blocked).");
    }
  };

  const handleSaveManualHook = async () => {
    if (!selectedTrack) return;
    setSaving(true);
    try {
      const res = await fetch("/api/hooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackId: selectedTrack.id,
          startSec: draftStart,
          endSec: draftEnd,
        }),
      });
      if (!res.ok) {
        setStatusNote("Failed to save manual hook (check 5s min length).");
        return;
      }
      const updated = (await res.json()) as {
        track: CatalogTrack;
        history: HookRecord[];
      };
      setTracks((prev) =>
        prev.map((t) => (t.id === updated.track.id ? updated.track : t))
      );
      setHistory(updated.history);
      setStatusNote(
        `Saved manual v${updated.track.hook.version} (${updated.track.hook.startSec}s–${updated.track.hook.endSec}s) · verified`
      );
    } finally {
      setSaving(false);
    }
  };

  const activeDuration = selectedTrack?.durationSec ?? 210;
  const inPct = (draftStart / activeDuration) * 100;
  const outPct = (draftEnd / activeDuration) * 100;
  const oldInPct = selectedTrack
    ? (selectedTrack.hook.startSec / activeDuration) * 100
    : 0;
  const oldOutPct = selectedTrack
    ? (selectedTrack.hook.endSec / activeDuration) * 100
    : 20;

  return (
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/play"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-[#b8b8cc] transition-transform duration-150 hover:scale-[1.02] hover:text-[#f6f6fb]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Decks
          </Link>
          <h1 className="font-display text-2xl font-bold text-[#f6f6fb] sm:text-3xl">
            Hook Studio
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void handleImportSeed()}
          disabled={importing}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#161624] px-4 py-2 text-xs font-medium text-[#f6f6fb] transition-transform duration-150 hover:scale-[1.02] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${importing ? "animate-spin" : ""}`} />
          Re-import seed.csv
        </button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Catalog Sidebar */}
        <aside className="rounded-3xl border border-white/10 bg-[#0e0e16] p-5 lg:col-span-4">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              void refreshCatalog(lane, e.target.value);
            }}
            placeholder="Search songs, artists, moods..."
            aria-label="Search catalog"
            className="w-full rounded-xl border border-white/10 bg-[#161624] px-3.5 py-2.5 text-sm text-[#f6f6fb] placeholder:text-[#8a8aa3] focus:border-[var(--accent-energy)] focus:outline-none"
          />

          <div className="mt-3 flex flex-wrap gap-1.5">
            {LANE_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setLane(f.id);
                  void refreshCatalog(f.id, search);
                }}
                className={`rounded-full border px-3 py-1 font-mono text-[11px] ${
                  lane === f.id
                    ? "border-[var(--accent-energy)] bg-[var(--accent-energy)]/15 text-[#f6f6fb]"
                    : "border-white/10 bg-white/5 text-[#b8b8cc]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <ul
            data-testid="studio-track-list"
            className="mt-4 max-h-[480px] space-y-2 overflow-y-auto pr-1"
          >
            {tracks.map((track) => {
              const active = track.id === selectedTrack?.id;
              return (
                <li key={track.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(track.id)}
                    className={`w-full rounded-2xl border px-3.5 py-3 text-left transition-colors ${
                      active
                        ? "border-[var(--accent-energy)] bg-[#161624]"
                        : "border-white/8 bg-[#12121d] hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-[#f6f6fb]">
                        {track.title}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                          track.hook.status === "verified"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-amber-500/15 text-amber-200"
                        }`}
                      >
                        {track.hook.source}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#b8b8cc]">
                      {track.artist} · {track.hook.startSec}s–{track.hook.endSec}s
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Main Studio Editor */}
        <section className="rounded-3xl border border-white/10 bg-[#0e0e16] p-6 lg:col-span-8">
          {selectedTrack ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#b8b8cc]">
                    {selectedTrack.lang} · {selectedTrack.bpm} BPM · Key{" "}
                    {selectedTrack.camelotKey}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-[#f6f6fb]">
                    {selectedTrack.title}
                  </h2>
                  <p className="text-sm text-[#b8b8cc]">
                    {selectedTrack.artist} ({selectedTrack.year})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    data-testid="studio-hook-status"
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs ${
                      selectedTrack.hook.status === "verified"
                        ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                        : "border-amber-400/40 bg-amber-500/15 text-amber-200"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {selectedTrack.hook.status} · {selectedTrack.hook.source} (
                    {Math.round(selectedTrack.hook.confidence * 100)}%)
                  </span>
                </div>
              </div>

              {/* Visible Preview Deck (>= 200x113) */}
              <div className="mt-5 flex flex-wrap items-center gap-5 rounded-2xl border border-white/10 bg-[#12121d] p-4">
                <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
                  <div
                    ref={previewDeckARef}
                    data-testid="studio-yt-preview"
                    className="h-[124px] w-[220px] min-h-[113px] min-w-[200px]"
                  />
                </div>

                <div className="flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-[#b8b8cc]">
                      A/B Cut Compare:
                    </span>
                    <button
                      type="button"
                      data-testid="ab-old-btn"
                      onClick={() => setAbMode("old")}
                      className={`rounded-full px-3 py-1 font-mono text-xs ${
                        abMode === "old"
                          ? "bg-white text-[#07070b] font-bold"
                          : "border border-white/15 bg-white/5 text-[#b8b8cc]"
                      }`}
                    >
                      Old ({selectedTrack.hook.startSec}s–
                      {selectedTrack.hook.endSec}s)
                    </button>
                    <button
                      type="button"
                      data-testid="ab-new-btn"
                      onClick={() => setAbMode("new")}
                      className={`rounded-full px-3 py-1 font-mono text-xs ${
                        abMode === "new"
                          ? "bg-[var(--accent-energy)] text-[#07070b] font-bold"
                          : "border border-white/15 bg-white/5 text-[#b8b8cc]"
                      }`}
                    >
                      New ({draftStart}s–{draftEnd}s)
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      data-testid="preview-window-btn"
                      disabled={!previewReady}
                      onClick={() => void handlePreviewWindow()}
                      className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-[#f6f6fb] hover:bg-white/15 disabled:opacity-50"
                    >
                      {previewing ? (
                        <>
                          <Square className="h-3.5 w-3.5" />
                          Stop Preview
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          {previewReady ? "Preview this window" : "Loading player..."}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      data-testid="save-hook-btn"
                      onClick={() => void handleSaveManualHook()}
                      disabled={saving}
                      className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-energy)] px-5 py-2 text-xs font-bold text-[#07070b] transition-transform duration-150 hover:scale-[1.03] disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving ? "Saving..." : "Save Manual Hook"}
                    </button>
                  </div>

                  <p className="font-mono text-xs text-[#b8b8cc]">
                    {statusNote}
                  </p>
                </div>
              </div>

              {/* Draggable IN / OUT Timeline */}
              <div className="mt-6 rounded-2xl border border-white/10 bg-[#12121d] p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-mono text-xs text-[#f6f6fb]">
                    <Scissors className="h-3.5 w-3.5 text-[var(--accent-energy)]" />
                    Hook Timeline (0s — {activeDuration}s)
                  </div>
                  <span className="font-mono text-xs text-[#b8b8cc]">
                    Length: {(draftEnd - draftStart).toFixed(1)}s
                  </span>
                </div>

                <div
                  ref={timelineRef}
                  data-testid="hook-timeline"
                  onPointerMove={(e) => handlePointerMoveOnTimeline(e.clientX)}
                  onPointerUp={() => {
                    draggingHandleRef.current = null;
                  }}
                  onPointerLeave={() => {
                    draggingHandleRef.current = null;
                  }}
                  className="relative mt-5 h-12 w-full select-none rounded-xl border border-white/10 bg-[#07070b]"
                >
                  {/* Old Hook Ghost Range */}
                  <div
                    className="pointer-events-none absolute top-1 bottom-1 rounded-lg border border-dashed border-white/30 bg-white/5"
                    style={{
                      left: `${oldInPct}%`,
                      width: `${Math.max(2, oldOutPct - oldInPct)}%`,
                    }}
                  />

                  {/* New Draft Heat Gradient Window */}
                  <div
                    className="pointer-events-none absolute top-0 bottom-0 rounded-xl bg-gradient-to-r from-[var(--accent-energy)]/35 via-[var(--accent-energy)]/55 to-amber-400/40"
                    style={{
                      left: `${inPct}%`,
                      width: `${Math.max(2, outPct - inPct)}%`,
                    }}
                  />

                  {/* IN Handle */}
                  <button
                    type="button"
                    aria-label="Drag IN handle"
                    data-testid="handle-in"
                    onPointerDown={(e) => {
                      draggingHandleRef.current = "in";
                      e.currentTarget.setPointerCapture(e.pointerId);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowLeft")
                        setDraftStart((s) => Math.max(0, s - 1));
                      if (e.key === "ArrowRight")
                        setDraftStart((s) => Math.min(draftEnd - 5, s + 1));
                    }}
                    style={{ left: `${inPct}%` }}
                    className="absolute top-0 bottom-0 -ml-2.5 flex w-5 cursor-ew-resize items-center justify-center rounded-md bg-[var(--accent-energy)] font-mono text-[10px] font-bold text-[#07070b] shadow"
                  >
                    IN
                  </button>

                  {/* OUT Handle */}
                  <button
                    type="button"
                    aria-label="Drag OUT handle"
                    data-testid="handle-out"
                    onPointerDown={(e) => {
                      draggingHandleRef.current = "out";
                      e.currentTarget.setPointerCapture(e.pointerId);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowLeft")
                        setDraftEnd((s) => Math.max(draftStart + 5, s - 1));
                      if (e.key === "ArrowRight")
                        setDraftEnd((s) => Math.min(activeDuration, s + 1));
                    }}
                    style={{ left: `${outPct}%` }}
                    className="absolute top-0 bottom-0 -ml-2.5 flex w-5 cursor-ew-resize items-center justify-center rounded-md bg-amber-300 font-mono text-[10px] font-bold text-[#07070b] shadow"
                  >
                    OUT
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4">
                  <label className="block text-xs text-[#b8b8cc]">
                    IN (seconds)
                    <input
                      type="number"
                      data-testid="input-hook-start"
                      min={0}
                      max={Math.max(0, draftEnd - 5)}
                      value={draftStart}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val)) setDraftStart(val);
                      }}
                      onBlur={() =>
                        setDraftStart((s) =>
                          Math.max(0, Math.min(s, draftEnd - 5))
                        )
                      }
                      className="mt-1 w-full rounded-xl border border-white/10 bg-[#07070b] px-3 py-2 font-mono text-sm text-[#f6f6fb]"
                    />
                  </label>
                  <label className="block text-xs text-[#b8b8cc]">
                    OUT (seconds)
                    <input
                      type="number"
                      data-testid="input-hook-end"
                      min={draftStart + 5}
                      max={activeDuration}
                      value={draftEnd}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val)) setDraftEnd(val);
                      }}
                      onBlur={() =>
                        setDraftEnd((endVal) =>
                          Math.min(
                            activeDuration,
                            Math.max(draftStart + 5, endVal)
                          )
                        )
                      }
                      className="mt-1 w-full rounded-xl border border-white/10 bg-[#07070b] px-3 py-2 font-mono text-sm text-[#f6f6fb]"
                    />
                  </label>
                </div>
              </div>

              {/* History & Source Priority */}
              <div className="mt-6 rounded-2xl border border-white/10 bg-[#12121d] p-5">
                <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#b8b8cc]">
                  <History className="h-3.5 w-3.5" />
                  Version History (Priority: manual &gt; curated &gt; telemetry &gt; llm_guess &gt; fallback)
                </div>
                <ul data-testid="hook-history-list" className="mt-3 space-y-2">
                  {history.length === 0 ? (
                    <li className="text-xs text-[#8a8aa3]">
                      No manual or curated overrides yet — currently using{" "}
                      {selectedTrack.hook.source} (20% start, 45s window,{" "}
                      {selectedTrack.hook.status}).
                    </li>
                  ) : (
                    history.map((h) => (
                      <li
                        key={h.id}
                        className="flex items-center justify-between rounded-xl border border-white/8 bg-[#07070b] px-3.5 py-2 font-mono text-xs text-[#f6f6fb]"
                      >
                        <span>
                          v{h.version} · {h.source} · {h.startSec}s–{h.endSec}s
                        </span>
                        <span className="text-[#b8b8cc]">
                          {h.status} ({Math.round(h.confidence * 100)}%)
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#b8b8cc]">No tracks in catalog.</p>
          )}
        </section>
      </div>
    </main>
  );
}
