import { PlanLanguagesStep } from "@/components/PlanLanguagesStep";
import { getCatalogStats } from "@/lib/db/catalog-repo";

export const dynamic = "force-dynamic";

export default async function PlanLanguagesPage({
  searchParams,
}: {
  searchParams: Promise<{ mood?: string; vibe?: string }>;
}) {
  const sp = await searchParams;
  const catalogStats = await getCatalogStats();
  return (
    <PlanLanguagesStep
      catalogStats={catalogStats}
      moodId={sp.mood}
      customVibe={sp.vibe}
    />
  );
}
