import { PlanVibeStep } from "@/components/PlanVibeStep";
import { getCatalogStats } from "@/lib/db/catalog-repo";

export const dynamic = "force-dynamic";

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ mood?: string }>;
}) {
  const sp = await searchParams;
  const catalogStats = await getCatalogStats();
  return <PlanVibeStep catalogStats={catalogStats} initialMoodId={sp.mood} />;
}
