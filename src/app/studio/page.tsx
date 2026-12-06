import { queryCatalog } from "@/lib/db/catalog-repo";
import { HookStudioClient } from "@/components/HookStudioClient";

export const dynamic = "force-dynamic";

interface StudioPageProps {
  searchParams: Promise<{
    trackId?: string;
  }>;
}

export default async function StudioPage({ searchParams }: StudioPageProps) {
  const params = await searchParams;
  const tracks = await queryCatalog();

  return (
    <HookStudioClient initialTracks={tracks} initialTrackId={params.trackId} />
  );
}
