import { NextRequest, NextResponse } from "next/server";
import { CatalogFilterSchema, queryCatalog } from "@/lib/db/catalog-repo";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizeText } from "@/lib/security/sanitize";

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`catalog:${ip}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const sp = req.nextUrl.searchParams;
  const rawFilter = {
    lane: sp.get("lane") ? sanitizeText(sp.get("lane")!, 80) : undefined,
    lang: sp.get("lang") ? sanitizeText(sp.get("lang")!, 40) : undefined,
    mood: sp.get("mood") ? sanitizeText(sp.get("mood")!, 40) : undefined,
    search: sp.get("search") ? sanitizeText(sp.get("search")!, 120) : undefined,
  };

  const parsed = CatalogFilterSchema.safeParse(rawFilter);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid filter parameters", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const tracks = await queryCatalog(parsed.data);
  return NextResponse.json({ tracks, count: tracks.length });
}
