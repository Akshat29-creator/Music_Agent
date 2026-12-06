import { CrowdGuestClient } from "@/components/CrowdGuestClient";
import { queryCatalog } from "@/lib/db/catalog-repo";
import { getSetBySlug, listCrowdRequests } from "@/lib/db/sets-repo";

export const dynamic = "force-dynamic";

export default async function CrowdPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [savedSet, requests, catalog] = await Promise.all([
    getSetBySlug(slug),
    listCrowdRequests(slug),
    queryCatalog(),
  ]);

  return (
    <CrowdGuestClient
      slug={slug}
      initialSet={savedSet}
      initialRequests={requests}
      catalog={catalog}
    />
  );
}
