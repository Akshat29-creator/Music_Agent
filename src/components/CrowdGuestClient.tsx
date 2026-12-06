"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { Flame, Music2, Send, SkipForward, ThumbsUp } from "lucide-react";
import type { CatalogTrack } from "@/lib/catalog/seed-importer";
import type { CrowdRequest, SavedSet } from "@/lib/db/sets-repo";
import { triggerHaptic } from "@/lib/haptics";

interface CrowdGuestClientProps {
  readonly slug: string;
  readonly initialSet: SavedSet | null;
  readonly initialRequests: readonly CrowdRequest[];
  readonly catalog: readonly CatalogTrack[];
}

export function CrowdGuestClient({
  slug,
  initialSet,
  initialRequests,
  catalog,
}: CrowdGuestClientProps) {
  const [setState, setSetState] = useState<SavedSet | null>(initialSet);
  const [requests, setRequests] = useState<readonly CrowdRequest[]>(
    initialRequests
  );
  const [search, setSearch] = useState("");
  const [guestName, setGuestName] = useState("");
  const [dedication, setDedication] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const refreshCrowd = useCallback(async () => {
    try {
      const res = await fetch(`/api/crowd?slug=${encodeURIComponent(slug)}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        set: SavedSet | null;
        requests: CrowdRequest[];
      };
      if (data.set) setSetState(data.set);
      if (data.requests) setRequests(data.requests);
    } catch {
      // Ignore transient network errors
    }
  }, [slug]);

  useEffect(() => {
    const timer = setInterval(() => void refreshCrowd(), 4000);

    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!sbUrl || !sbKey) {
      return () => clearInterval(timer);
    }

    const client = createClient(sbUrl, sbKey);
    const channel = client
      .channel(`crowd-${slug}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "requests" },
        () => void refreshCrowd()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sets" },
        () => void refreshCrowd()
      )
      .subscribe();

    return () => {
      clearInterval(timer);
      void client.removeChannel(channel);
    };
  }, [refreshCrowd, slug]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter((t) =>
      `${t.title} ${t.artist} ${t.lang} ${t.moods.join(" ")}`
        .toLowerCase()
        .includes(q)
    );
  }, [catalog, search]);

  const nowPlaying =
    setState?.tracks[setState.currentIndex] ?? setState?.tracks[0] ?? null;

  const sendAction = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/crowd", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, slug }),
    });
    if (res.ok) {
      await refreshCrowd();
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
      <header className="rounded-3xl border border-white/12 bg-[#0e0e16] p-5">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-energy)]">
          CueClub Crowd Mode · #{slug}
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#f6f6fb]">
          {setState?.name ?? "Live Party Floor"}
        </h1>

        {nowPlaying && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#161624] p-4">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#8a8aa3]">
                Now Playing
              </p>
              <p className="truncate font-display text-lg font-bold text-[#f6f6fb]">
                {nowPlaying.title}
              </p>
              <p className="truncate text-xs text-[#b8b8cc]">
                {nowPlaying.artist}
              </p>
            </div>
            <Music2 className="h-7 w-7 shrink-0 text-[var(--accent-energy)]" />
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
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 py-3 font-mono text-sm font-semibold text-[#f6f6fb] active:scale-[0.97]"
          >
            <SkipForward className="h-4 w-4" />
            Skip Vote ({setState?.skipVotes ?? 0})
          </button>
        </div>
      </header>

      {/* Request a Song */}
      <section className="mt-6 rounded-3xl border border-white/10 bg-[#0e0e16] p-5">
        <h2 className="font-display text-lg font-bold text-[#f6f6fb]">
          Request a Song (No Signup)
        </h2>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <input
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Your name (optional)"
            aria-label="Your name"
            className="rounded-xl border border-white/10 bg-[#161624] px-3.5 py-2 text-sm text-[#f6f6fb] placeholder:text-[#8a8aa3]"
          />
          <input
            type="text"
            value={dedication}
            onChange={(e) => setDedication(e.target.value)}
            placeholder="Dedication (e.g. For Rahul!)"
            aria-label="Dedication message"
            className="rounded-xl border border-white/10 bg-[#161624] px-3.5 py-2 text-sm text-[#f6f6fb] placeholder:text-[#8a8aa3]"
          />
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search any song or artist..."
            aria-label="Search songs to request"
            className="flex-1 rounded-xl border border-white/10 bg-[#161624] px-3.5 py-2.5 text-sm text-[#f6f6fb] placeholder:text-[#8a8aa3]"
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
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-energy)]/50 bg-[var(--accent-energy)]/15 px-4 py-2.5 text-xs font-bold text-[#f6f6fb]"
            >
              <Send className="h-3.5 w-3.5 text-[var(--accent-energy)]" />
              Send &ldquo;{search.trim().slice(0, 18)}&rdquo;
            </button>
          )}
        </div>

        {notice && (
          <p className="mt-2 font-mono text-xs text-[var(--accent-energy)]">
            {notice}
          </p>
        )}

        <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
          {filteredCatalog.slice(0, 100).map((track) => (
            <li
              key={track.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/8 bg-[#12121d] px-3.5 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://i.ytimg.com/vi/${track.ytId}/default.jpg`}
                  alt=""
                  className="h-10 w-10 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#f6f6fb]">
                    {track.title}
                  </p>
                  <p className="truncate text-xs text-[#b8b8cc]">
                    {track.artist} · {track.lang}
                  </p>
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
                  setNotice(`Requested "${track.title}"!`);
                  setDedication("");
                  setBusyId(null);
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent-energy)] px-3.5 py-1.5 text-xs font-bold text-[#07070b]"
              >
                <Send className="h-3 w-3" />
                Request
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Upvote Crowd Queue */}
      <section className="mt-6 rounded-3xl border border-white/10 bg-[#0e0e16] p-5">
        <h2 className="font-display text-lg font-bold text-[#f6f6fb]">
          Crowd Requests ({requests.length})
        </h2>
        <ul data-testid="crowd-request-list" className="mt-3 space-y-2">
          {requests.length === 0 ? (
            <li className="text-xs text-[#8a8aa3]">
              No requests yet — pick the next banger above!
            </li>
          ) : (
            requests.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/8 bg-[#12121d] px-4 py-3"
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
                  onClick={() =>
                    void sendAction({ action: "upvote", requestId: r.id })
                  }
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-xs text-[#f6f6fb]"
                >
                  <ThumbsUp className="h-3.5 w-3.5 text-[var(--accent-energy)]" />
                  {r.votes}
                </button>
              </li>
            ))
          )}
        </ul>
      </section>
    </main>
  );
}
