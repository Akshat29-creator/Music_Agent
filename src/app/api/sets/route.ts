import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DemoTrackSchema } from "@/lib/player/types";
import { saveOrUpdateSet } from "@/lib/db/sets-repo";
import { checkRateLimit } from "@/lib/security/rate-limit";

const SaveSetBodySchema = z.object({
  slug: z.string().min(2).max(64).optional(),
  name: z.string().min(1).max(120),
  lane: z.string().min(1).max(80),
  vibe: z.string().min(1).max(500),
  tracks: z.array(DemoTrackSchema).min(1).max(60),
  energyCurve: z.array(z.number().int().min(1).max(10)).min(1).max(16),
  currentIndex: z.number().int().min(0).optional(),
  fireCount: z.number().int().min(0).optional(),
  skipVotes: z.number().int().min(0).optional(),
  dedication: z
    .object({
      to: z.string().min(1).max(80),
      message: z.string().max(160).optional(),
    })
    .nullable()
    .optional(),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`sets-post:${ip}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = SaveSetBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid set payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const saved = await saveOrUpdateSet(parsed.data);
  return NextResponse.json({ set: saved });
}
