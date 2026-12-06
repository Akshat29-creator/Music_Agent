import { NextRequest, NextResponse } from "next/server";
import { logStructured } from "@/lib/logger";
import { runTelemetryRefinementJob } from "@/lib/telemetry/telemetry-service";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const summary = await runTelemetryRefinementJob();
  logStructured("info", "telemetry.cron_completed", summary);
  return NextResponse.json(summary);
}
