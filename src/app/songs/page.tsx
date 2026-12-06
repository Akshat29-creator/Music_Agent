import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCatalogStats } from "@/lib/db/catalog-repo";
import { PARTY_SONG_LISTS } from "@/lib/themes/mood-themes";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Party Song Lists — CueClub",
  description:
    "The songs CueClub plays, by language and mood across 21 curated party lists. Every song starts at its best part.",
};

export default async function SongsIndexPage() {
  const stats = await getCatalogStats();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "CueClub Party Song Lists",
    numberOfItems: PARTY_SONG_LISTS.length,
    itemListElement: PARTY_SONG_LISTS.map((list, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: `${list.title} (${stats.byListSlug[list.slug] ?? 0} songs)`,
    })),
  };

  return (
    <main className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="font-mono text-xs font-extrabold uppercase tracking-[0.2em] text-[#a3e635]"
        >
          CUECLUB
        </Link>
        <span className="font-mono text-xs text-[#8a8aa3]">
          {stats.total} verified tracks
        </span>
      </div>

      <h1 className="mt-6 font-display text-5xl font-extrabold uppercase tracking-tight text-[#f6f6fb] sm:text-7xl">
        PARTY SONG LISTS
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#b8b8cc] sm:text-base">
        The songs CueClub plays, by language and mood. Every song is verified
        embeddable on YouTube, and CueClub starts each one at its best part.
        Pick a list and play it as a set.
      </p>

      <section
        data-testid="party-song-lists-grid"
        className="mt-10 grid gap-3 sm:grid-cols-2"
      >
        {PARTY_SONG_LISTS.map((list) => {
          const count = stats.byListSlug[list.slug] ?? 0;
          return (
            <Link
              key={list.slug}
              href={`/songs/${list.slug}`}
              className="rounded-2xl border border-white/12 bg-[#0b0b0f] p-5 transition-colors hover:border-[#a3e635]/60 hover:bg-[#12121a]"
            >
              <h2 className="font-display text-lg font-extrabold uppercase text-[#f6f6fb]">
                {list.title}
              </h2>
              <p className="mt-1 font-mono text-xs text-[#8a8aa3]">
                {count} songs
              </p>
            </Link>
          );
        })}
      </section>

      <div className="mt-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-2xl bg-[#a3e635] px-7 py-4 font-display text-base font-extrabold uppercase text-[#07070b] transition-transform duration-150 hover:scale-[1.02]"
        >
          BUILD YOUR SET
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </main>
  );
}
