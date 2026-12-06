"use client";

import Link from "next/link";

export default function PlayError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
      <h1 className="font-display text-3xl font-bold text-[#f6f6fb]">
        Could Not Initialize Console
      </h1>
      <p className="mt-3 text-sm text-[#b8b8cc]">
        {error.message || "Check your connection and retry."}
      </p>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-[var(--accent-energy)] px-5 py-2.5 text-sm font-bold text-[#07070b]"
        >
          Retry Decks
        </button>
        <Link
          href="/"
          className="rounded-full border border-white/15 px-5 py-2.5 text-sm text-[#f6f6fb]"
        >
          Back Home
        </Link>
      </div>
    </main>
  );
}
