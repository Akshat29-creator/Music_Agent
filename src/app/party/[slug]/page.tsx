import { headers } from "next/headers";
import { PartyScreenClient } from "@/components/PartyScreenClient";
import { generateQrDataUrl } from "@/lib/crowd/qr";
import { getSetBySlug } from "@/lib/db/sets-repo";

export const dynamic = "force-dynamic";

export default async function PartyScreenPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const savedSet = await getSetBySlug(slug);
  const hdrs = await headers();
  const host = hdrs.get("host") ?? "127.0.0.1:3000";
  const proto = host.includes("localhost") || host.includes("127.0.0.1") ? "http" : "https";
  const crowdUrl = `${proto}://${host}/crowd/${slug}`;
  const qrDataUrl = await generateQrDataUrl(crowdUrl);

  return (
    <PartyScreenClient
      slug={slug}
      initialSet={savedSet}
      qrDataUrl={qrDataUrl}
      crowdUrl={crowdUrl}
    />
  );
}
