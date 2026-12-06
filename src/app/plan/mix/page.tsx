import { PlanMixStep } from "@/components/PlanMixStep";
import { getCatalogStats } from "@/lib/db/catalog-repo";

export const dynamic = "force-dynamic";

export default async function PlanMixPage({
  searchParams,
}: {
  searchParams: Promise<{ mood?: string; langs?: string; vibe?: string }>;
}) {
  const sp = await searchParams;
  const catalogStats = await getCatalogStats();
  return (
    <PlanMixStep
      catalogStats={catalogStats}
      moodId={sp.mood}
      langsParam={sp.langs}
      customVibe={sp.vibe}
    />
  );
}
