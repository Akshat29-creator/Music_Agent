import { NextRequest, NextResponse } from "next/server";
import { logStructured } from "@/lib/logger";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  recordTelemetryEvent,
  TelemetryEventInputSchema,
} from "@/lib/telemetry/telemetry-service";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`telemetry:${ip}`, 180, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = TelemetryEventInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid telemetry event", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const saved = await recordTelemetryEvent(parsed.data);
  logStructured("info", "telemetry.recorded", {
    trackId: saved.trackId,
    event: saved.event,
    atSec: saved.atSec,
  });

  return NextResponse.json({ ok: true, id: saved.id });
}
