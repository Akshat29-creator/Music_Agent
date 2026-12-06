import { NextRequest, NextResponse } from "next/server";
import { getSetBySlug, listCrowdRequests } from "@/lib/db/sets-repo";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const set = await getSetBySlug(slug);
  if (!set) {
    return NextResponse.json({ error: "Set not found" }, { status: 404 });
  }
  const requests = await listCrowdRequests(set.slug);
  return NextResponse.json({ set, requests });
}
