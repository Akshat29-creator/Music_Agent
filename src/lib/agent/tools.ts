import { getTrackHooks, queryCatalog } from "@/lib/db/catalog-repo";
import { verifyYouTubeVideos } from "@/lib/youtube/data-api";

export async function toolQueryCatalog(filters: {
  lane?: string;
  lang?: string;
  mood?: string;
  search?: string;
  energyMin?: number;
  energyMax?: number;
  excludeArtists?: string[];
}) {
  return queryCatalog(filters);
}

export async function toolGetTrack(id: string) {
  const data = await getTrackHooks(id);
  return data.track;
}

export async function toolCheckEmbeddable(id: string): Promise<boolean> {
  const data = await getTrackHooks(id);
  if (!data.track) return false;
  if (!data.track.embeddable) return false;
  const verified = await verifyYouTubeVideos([data.track.ytId]);
  return verified.get(data.track.ytId)?.embeddable ?? true;
}

export async function toolProposeHook(id: string) {
  const data = await getTrackHooks(id);
  return data.winningHook;
}

export function toolGetRoomState(params: {
  prompt: string;
  lane: string;
  energyCurve: number[];
  lockedTrackIds: string[];
  excludeArtists: string[];
}) {
  return {
    prompt: params.prompt,
    lane: params.lane,
    energyCurve: params.energyCurve,
    lockedHeadCount: params.lockedTrackIds.length,
    excludeArtists: params.excludeArtists,
  };
}
