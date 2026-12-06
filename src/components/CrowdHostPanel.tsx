"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Copy, MonitorPlay, QrCode, Share2, Trophy, X } from "lucide-react";
import QRCode from "qrcode";
import type { CrowdRequest } from "@/lib/db/sets-repo";

interface CrowdHostPanelProps {
  readonly setSlug: string;
  readonly lane: string;
  readonly moodId?: string;
  readonly lanOrigin?: string | null;
  readonly onApproveRequest: (req: CrowdRequest) => void;
  readonly onOpenRecap: () => void;
  readonly onSyncCrowdCounts?: (fireCount: number, skipVotes: number) => void;
}

function CrowdHostPanelImpl({
  setSlug,
  lane,
  moodId,
  lanOrigin = null,
  onApproveRequest,
  onOpenRecap,
  onSyncCrowdCounts,
}: CrowdHostPanelProps) {
  const [requests, setRequests] = useState<CrowdRequest[]>([]);
  const [qrUrl, setQrUrl] = useState<string>("");
  const [scanUrl, setScanUrl] = useState<string>("");
  const [publicOrigin, setPublicOrigin] = useState<string | null>(null);
  const [detectedLan, setDetectedLan] = useState<string | null>(lanOrigin);
  const [preferLan, setPreferLan] = useState<boolean>(false);
  const [autoAccept, setAutoAccept] = useState<boolean>(false);
  const [copied, setCopied] = useState(false);

  const onApproveRef = useRef(onApproveRequest);
  const onSyncRef = useRef(onSyncCrowdCounts);
  const autoAcceptRef = useRef(autoAccept);
  const inFlightRef = useRef(false);
  const lastRequestsSigRef = useRef("");
  const lastCountsRef = useRef<{ fire: number; skip: number } | null>(null);

  useEffect(() => {
    onApproveRef.current = onApproveRequest;
  }, [onApproveRequest]);

  useEffect(() => {
    onSyncRef.current = onSyncCrowdCounts;
  }, [onSyncCrowdCounts]);

  useEffect(() => {
    autoAcceptRef.current = autoAccept;
  }, [autoAccept]);

  // Discover live Docker public HTTPS tunnel or LAN IPv4 once on mount
  useEffect(() => {
    let cancelled = false;
    const resolveOrigins = async () => {
      try {
        const res = await fetch("/api/host-origin", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          publicUrl?: string | null;
          lanOrigin?: string | null;
        };
        if (!cancelled) {
          if (data.publicUrl) setPublicOrigin(data.publicUrl);
          if (data.lanOrigin) setDetectedLan(data.lanOrigin);
        }
      } catch {
        // Fallback to passed lanOrigin
      }
    };
    void resolveOrigins();
    const retry = setTimeout(() => void resolveOrigins(), 4000);
    return () => {
      cancelled = true;
      clearTimeout(retry);
    };
  }, []);

  const handleModerate = useCallback(
    async (req: CrowdRequest, status: "approved" | "rejected") => {
      const res = await fetch("/api/crowd", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: req.id, status }),
      });
      if (res.ok && status === "approved") {
        onApproveRef.current(req);
      }
    },
    []
  );

  const pollRequests = useCallback(
    async (force = false) => {
      if (!setSlug || inFlightRef.current) return;
      if (
        !force &&
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      ) {
        return;
      }

      inFlightRef.current = true;
      try {
        const res = await fetch(`/api/crowd?slug=${encodeURIComponent(setSlug)}`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          set?: { fireCount?: number; skipVotes?: number } | null;
          requests?: CrowdRequest[];
        };

        if (data.set && onSyncRef.current) {
          const nextFire = data.set.fireCount ?? 0;
          const nextSkip = data.set.skipVotes ?? 0;
          if (
            !lastCountsRef.current ||
            lastCountsRef.current.fire !== nextFire ||
            lastCountsRef.current.skip !== nextSkip
          ) {
            lastCountsRef.current = { fire: nextFire, skip: nextSkip };
            onSyncRef.current(nextFire, nextSkip);
          }
        }

        if (data.requests) {
          let nextRequests = data.requests;
          if (autoAcceptRef.current) {
            const pending = nextRequests.filter((r) => r.status === "pending");
            if (pending.length > 0) {
              for (const req of pending) {
                await handleModerate(req, "approved");
              }
              const refreshed = await fetch(
                `/api/crowd?slug=${encodeURIComponent(setSlug)}`
              );
              if (refreshed.ok) {
                const rData = (await refreshed.json()) as {
                  requests?: CrowdRequest[];
                };
                if (rData.requests) nextRequests = rData.requests;
              }
            }
          }

          const sig = nextRequests
            .map((r) => `${r.id}:${r.status}:${r.votes}`)
            .join("|");
          if (sig !== lastRequestsSigRef.current) {
            lastRequestsSigRef.current = sig;
            setRequests(nextRequests);
          }
        }
      } catch {
        // Ignore transient poll errors
      } finally {
        inFlightRef.current = false;
      }
    },
    [handleModerate, setSlug]
  );

  // Separate QR code generation from polling so playhead updates never redraw QR
  useEffect(() => {
    if (!setSlug || typeof window === "undefined") return;
    let cancelled = false;
    const isLocalHost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    const resolvedBase =
      !preferLan && publicOrigin
        ? publicOrigin
        : isLocalHost && detectedLan
          ? detectedLan
          : window.location.origin;
    const crowdUrl = `${resolvedBase}/crowd/${setSlug}${
      moodId ? `?mood=${encodeURIComponent(moodId)}` : ""
    }`;
    setScanUrl(crowdUrl);
    void QRCode.toDataURL(crowdUrl, {
      margin: 1,
      width: 140,
      color: { dark: "#07070b", light: "#f6f6fb" },
    }).then((url) => {
      if (!cancelled) setQrUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [detectedLan, moodId, preferLan, publicOrigin, setSlug]);

  // Isolated polling loop strictly scoped to setSlug
  useEffect(() => {
    if (!setSlug || typeof window === "undefined") return;
    lastRequestsSigRef.current = "";
    lastCountsRef.current = null;
    void pollRequests(true);

    const timer = setInterval(() => void pollRequests(false), 3500);
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void pollRequests(true);
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pollRequests, setSlug]);

  const sharePath = `/s/${setSlug}?lane=${encodeURIComponent(lane)}`;
  const pendingRequests = requests.filter((r) => r.status === "pending");

  return (
    <section
      aria-label="Crowd Mode & Party Sharing"
      className="mt-6 rounded-3xl border border-white/10 p-6 transition-colors duration-500"
      style={{
        background: "var(--mood-panel, #0e0e16)",
        borderColor: "var(--mood-border, rgba(255, 255, 255, 0.1))",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <QrCode className="h-5 w-5 text-[var(--accent-energy)]" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#f6f6fb]">
              Crowd Mode &amp; Party Screen
            </h2>
            <p className="font-mono text-xs text-[#b8b8cc]">
              Share slug: {setSlug} · {pendingRequests.length} pending requests
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="copy-share-link-btn"
            onClick={() => {
              const full = `${window.location.origin}${sharePath}`;
              void navigator.clipboard?.writeText(full);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#f6f6fb]"
          >
            {copied ? <Copy className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
            {copied ? "Copied Share Link" : "Copy Share Link"}
          </button>

          <Link
            href={`/crowd/${setSlug}`}
            data-testid="open-crowd-link"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#f6f6fb]"
          >
            Guest Crowd Page
          </Link>

          <Link
            href={`/party/${setSlug}`}
            data-testid="open-party-screen-link"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#f6f6fb]"
          >
            <MonitorPlay className="h-3.5 w-3.5 text-[var(--accent-energy)]" />
            Party Screen (TV)
          </Link>

          <button
            type="button"
            data-testid="open-recap-btn"
            onClick={onOpenRecap}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-energy)] px-4 py-2 text-xs font-bold text-[#07070b]"
          >
            <Trophy className="h-3.5 w-3.5" />
            Recap &amp; Export
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-[160px_1fr]">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#12121d] p-3">
          {qrUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrUrl}
              alt="QR code for guests to request songs"
              className="h-32 w-32 rounded-xl"
            />
          ) : (
            <div className="h-32 w-32 animate-pulse rounded-xl bg-white/10" />
          )}
          <span className="mt-2 font-mono text-[10px] text-[#f6f6fb]">
            {publicOrigin && !preferLan ? "Public HTTPS QR (Any Phone)" : "Wi-Fi LAN QR"}
          </span>
          {scanUrl && (
            <a
              href={scanUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="crowd-qr-url"
              className="mt-1 max-w-[145px] truncate font-mono text-[9px] text-[var(--accent-energy)] underline"
              title={scanUrl}
            >
              {scanUrl.replace(/^https?:\/\//, "")}
            </a>
          )}
          {publicOrigin && detectedLan && (
            <button
              type="button"
              onClick={() => setPreferLan((p) => !p)}
              className="mt-1.5 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[9px] text-[#b8b8cc] hover:text-white"
            >
              Switch to {preferLan ? "Public HTTPS" : "Wi-Fi LAN"}
            </button>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#12121d] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-xs uppercase tracking-widest text-[#b8b8cc]">
              Incoming Guest Requests
            </h3>
            <button
              type="button"
              data-testid="toggle-auto-accept-crowd"
              onClick={() => setAutoAccept((prev) => !prev)}
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                autoAccept
                  ? "border-emerald-400/50 bg-emerald-500/15 font-bold text-emerald-200"
                  : "border-white/15 bg-white/5 text-[#b8b8cc]"
              }`}
            >
              Auto-Queue QR: {autoAccept ? "ON" : "OFF"}
            </button>
          </div>
          <ul data-testid="host-requests-list" className="mt-3 space-y-2">
            {requests.length === 0 ? (
              <li className="text-xs text-[#8a8aa3]">
                No guest requests yet. Share the QR code or /crowd/{setSlug}.
              </li>
            ) : (
              requests.map((req) => (
                <li
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#07070b] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#f6f6fb]">
                      {req.trackTitle} — {req.trackArtist}
                    </p>
                    <p className="text-xs text-[#b8b8cc]">
                      {req.guestName} · {req.votes} votes
                      {req.dedication ? ` · "${req.dedication}"` : ""}
                    </p>
                  </div>

                  {req.status === "pending" ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        data-testid={`approve-req-${req.id}`}
                        onClick={async () => {
                          await handleModerate(req, "approved");
                          await pollRequests(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-3 py-1 text-xs font-bold text-[#07070b]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        data-testid={`reject-req-${req.id}`}
                        onClick={async () => {
                          await handleModerate(req, "rejected");
                          await pollRequests(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-xs text-[#b8b8cc]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="font-mono text-xs uppercase text-[var(--accent-energy)]">
                      {req.status}
                    </span>
                  )}
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}

export const CrowdHostPanel = memo(CrowdHostPanelImpl);
