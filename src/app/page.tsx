import { HomeShowcase } from "@/components/HomeShowcase";
import { LiveBlendDemo } from "@/components/LiveBlendDemo";
import { getCatalogStats } from "@/lib/db/catalog-repo";
import { Layers, Sliders, Users } from "lucide-react";

export const dynamic = "force-dynamic";

const PILLARS = [
  {
    icon: Layers,
    title: "Dual-Deck Hook Engine",
    description:
      "Every track pre-cues muted, skips dead intros, and glides across an 8s Pro Blend S-curve.",
  },
  {
    icon: Sliders,
    title: "Pro DJ AI Conductor",
    description:
      "Selects only from verified embeddable tracks matching your mood, BPM ±12%, Camelot wheel, and energy arc.",
  },
  {
    icon: Users,
    title: "Crowd Mode & Hook Studio",
    description:
      "Guests request & vote via QR code while you refine any hook window on a frame-accurate timeline.",
  },
] as const;

export default async function HomePage() {
  const catalogStats = await getCatalogStats();

  return (
    <div className="min-h-screen">
      <HomeShowcase catalogStats={catalogStats} />
      <LiveBlendDemo />

      <section
        aria-label="CueClub capabilities"
        className="relative z-10 mx-auto max-w-5xl px-5 pb-24 sm:px-8"
      >
        <div className="grid gap-5 md:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.title}
                className="rounded-3xl border border-white/10 bg-[#07070b]/80 p-6 backdrop-blur"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-[#161624]">
                  <Icon className="h-5 w-5 text-[var(--accent-energy)]" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-[#f6f6fb]">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#b8b8cc]">
                  {pillar.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
