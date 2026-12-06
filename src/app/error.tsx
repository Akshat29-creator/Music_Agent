"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
      <h1 className="font-display text-3xl font-bold text-[#f6f6fb]">
        Deck Glitch Detected
      </h1>
      <p className="mt-3 text-sm text-[#b8b8cc]">
        {error.message || "Something unexpected interrupted playback."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-full bg-[var(--accent-energy)] px-6 py-2.5 text-sm font-bold text-[#07070b]"
      >
        Reload CueClub
      </button>
    </main>
  );
}
