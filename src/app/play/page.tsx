import { DualDeckConsole } from "@/components/DualDeckConsole";
import { conductQuickOpeningSet } from "@/lib/agent/conductor";
import { makeSetSlug } from "@/lib/db/sets-repo";
import { getLanOrigin } from "@/lib/net/host-origin";
import { CutModeSchema, TransitionTypeSchema, type TransitionType } from "@/lib/player/types";
import type { CutMode } from "@/lib/transition-math";
import { resolveMoodTheme } from "@/lib/themes/mood-themes";

export const dynamic = "force-dynamic";

interface PlayPageProps {
  searchParams: Promise<{
    vibe?: string;
    lane?: string;
    mood?: string;
    langs?: string;
    era?: string;
    band?: string;
    curve?: string;
    transition?: string;
    cut?: string;
    demo?: string;
  }>;
}

export default async function PlayPage({ searchParams }: PlayPageProps) {
  const params = await searchParams;
  const theme = resolveMoodTheme(params.mood ?? params.lane);
  const vibe = params.vibe ?? theme.prompt;
  const lane = params.lane ?? theme.lane;
  const moodId = params.mood ?? theme.id;
  const langs = params.langs
    ? params.langs
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    : [];
  const demoMode = params.demo === "1";

  const era =
    params.era === "latest" || params.era === "retro" || params.era === "aunty-safe"
      ? params.era
      : "all";
  const energyBand =
    params.band === "chill" ||
    params.band === "build" ||
    params.band === "peak" ||
    params.band === "bangers"
      ? params.band
      : theme.energyBand;

  const parsedCurve = params.curve
    ? params.curve
        .split(",")
        .map((n) => Math.min(10, Math.max(1, Number(n) || 7)))
        .slice(0, 12)
    : [...theme.defaultCurve];
  const curve = parsedCurve.length >= 2 ? parsedCurve : [...theme.defaultCurve];

  const transitionParsed = TransitionTypeSchema.safeParse(params.transition);
  const initialTransition: TransitionType = transitionParsed.success
    ? transitionParsed.data
    : "pro-blend";

  const cutParsed = CutModeSchema.safeParse(params.cut);
  const initialCutMode: CutMode = cutParsed.success ? cutParsed.data : "club";
  const initialSetSlug = makeSetSlug(theme.id);
  const lanOrigin = getLanOrigin();

  let initialTracks = undefined;
  let initialSetName = undefined;
  let initialEnergyCurve = undefined;

  if (!demoMode) {
    const quick = await conductQuickOpeningSet({
      mode: "plan",
      prompt: vibe,
      lane,
      langs,
      moodId,
      era,
      energyBand,
      energyCurve: curve,
      targetCount: 30,
      lockedTrackIds: [],
      recentTrackIds: [],
      excludeArtists: [],
      peakNow: false,
    });
    initialTracks = quick.tracks;
    initialSetName = quick.plan.setName;
    initialEnergyCurve = quick.plan.energyCurve;
  }

  return (
    <DualDeckConsole
      vibe={vibe}
      lane={lane}
      moodId={moodId}
      initialLangs={langs}
      initialEra={era}
      initialEnergyBand={energyBand}
      initialTransition={initialTransition}
      initialCutMode={initialCutMode}
      demoMode={demoMode}
      initialSetSlug={initialSetSlug}
      lanOrigin={lanOrigin}
      initialPlannedTracks={initialTracks}
      initialSetName={initialSetName}
      initialEnergyCurve={initialEnergyCurve}
    />
  );
}
