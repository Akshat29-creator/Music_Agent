import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Play } from "lucide-react";
import { queryCatalog } from "@/lib/db/catalog-repo";
import { SEO_LANES } from "@/lib/seo/lanes";

export function generateStaticParams() {
  return SEO_LANES.map((l) => ({ lane: l.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lane: string }>;
}): Promise<Metadata> {
  const { lane } = await params;
  const def = SEO_LANES.find((l) => l.slug === lane);
  if (!def) return { title: "Lane Not Found — CueClub" };
  return {
    title: `${def.title} — CueClub`,
    description: def.description,
  };
}

export default async function SongsLanePage({
  params,
}: {
  params: Promise<{ lane: string }>;
}) {
  const { lane } = await params;
  const def = SEO_LANES.find((l) => l.slug === lane);
  if (!def) notFound();

  const tracks = await queryCatalog({ lane: def.laneQuery });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: def.title,
    description: def.description,
    numberOfItems: tracks.length,
    itemListElement: tracks.slice(0, 50).map((t, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: `${t.title} by ${t.artist}`,
    })),
  };

  return (
    <main className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Link
        href="/songs"
        className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-[#b8b8cc] hover:text-[#f6f6fb]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All Party Song Lists
      </Link>

      <div className="mt-6 rounded-3xl border border-white/10 bg-[#0e0e16] p-7">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#a3e635]">
          {def.laneQuery} · {tracks.length} tracks
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold uppercase text-[#f6f6fb] sm:text-4xl">
          {def.title}
        </h1>
        <p className="mt-2 text-base text-[#f6f6fb]">{def.headline}</p>
        <p className="mt-2 text-sm leading-relaxed text-[#b8b8cc]">
          {def.description}
        </p>

        <div className="mt-6">
          <Link
            href={`/play?lane=${encodeURIComponent(def.laneQuery)}&langs=${encodeURIComponent(def.lang)}&vibe=${encodeURIComponent(def.headline)}`}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#a3e635] px-6 py-3 font-display text-sm font-extrabold uppercase text-[#07070b]"
          >
            <Play className="h-4 w-4" />
            Play This List as a Set
          </Link>
        </div>
      </div>

      <ul className="mt-6 space-y-2.5">
        {tracks.slice(0, 60).map((t, idx) => (
          <li
            key={t.id}
            className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0e0e16] px-5 py-4"
          >
            <div>
              <p className="font-semibold text-[#f6f6fb]">
                {idx + 1}. {t.title}
              </p>
              <p className="text-xs text-[#b8b8cc]">
                {t.artist} · {t.year} · {t.bpm} BPM · Camelot {t.camelotKey}
              </p>
            </div>
            <span className="font-mono text-xs text-[#b8b8cc]">
              Energy {t.energy}/10
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
