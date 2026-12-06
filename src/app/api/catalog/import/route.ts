import { NextRequest, NextResponse } from "next/server";
import { importSeedCatalog } from "@/lib/db/catalog-repo";
import { checkRateLimit } from "@/lib/security/rate-limit";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`catalog-import:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const summary = await importSeedCatalog();
  return NextResponse.json(summary);
}
