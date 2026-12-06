import type { Metadata } from "next";
import { DualDeckConsole } from "@/components/DualDeckConsole";
import { getSetBySlug } from "@/lib/db/sets-repo";
import { getLanOrigin } from "@/lib/net/host-origin";

interface SetSharePageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lane?: string }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: SetSharePageProps): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const saved = await getSetBySlug(slug);
  const title = saved ? `${saved.name} — CueClub` : "CueClub Party Set";
  const lane = sp.lane ?? saved?.lane ?? "punjabi:party";

  return {
    title,
    description: `Listen to ${saved?.name ?? "this CueClub set"} in ${lane} mode — endless hook-to-hook transitions.`,
  };
}

export default async function SetSharePage({
  params,
  searchParams,
}: SetSharePageProps) {
  const { slug } = await params;
  const sp = await searchParams;
  const saved = await getSetBySlug(slug);

  const lane = sp.lane ?? saved?.lane ?? "punjabi:party";
  const vibe =
    saved?.vibe ?? `Shared CueClub set (${slug}) in ${lane} lane`;

  return (
    <DualDeckConsole
      vibe={vibe}
      lane={lane}
      initialSetSlug={slug}
      initialSavedSet={saved}
      lanOrigin={getLanOrigin()}
    />
  );
}
