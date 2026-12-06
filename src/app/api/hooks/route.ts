import { NextRequest, NextResponse } from "next/server";
import { getTrackHooks, saveManualHook } from "@/lib/db/catalog-repo";
import { SaveManualHookInputSchema } from "@/lib/hooks/hook-priority";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizeText } from "@/lib/security/sanitize";

export async function GET(req: NextRequest) {
  const rawTrackId = req.nextUrl.searchParams.get("trackId");
  if (!rawTrackId) {
    return NextResponse.json({ error: "trackId is required" }, { status: 400 });
  }

  const trackId = sanitizeText(rawTrackId, 120);
  const data = await getTrackHooks(trackId);
  if (!data.track) {
    return NextResponse.json({ error: "Track not found" }, { status: 404 });
  }

  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`hooks-post:${ip}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = SaveManualHookInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid hook payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const updated = await saveManualHook({
      ...parsed.data,
      trackId: sanitizeText(parsed.data.trackId, 120),
    });
    return NextResponse.json(updated);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to save hook";
    return NextResponse.json({ error: msg }, { status: 404 });
  }
}
