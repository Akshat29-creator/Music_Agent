import { NextRequest, NextResponse } from "next/server";
import { conductSetPlan } from "@/lib/agent/conductor";
import { AgentRequestSchema } from "@/lib/agent/schemas";
import { queryCatalog } from "@/lib/db/catalog-repo";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizeText } from "@/lib/security/sanitize";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`agent:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = AgentRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid agent request", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const sanitizedReq = {
    ...parsed.data,
    prompt: sanitizeText(parsed.data.prompt, 500),
    lane: sanitizeText(parsed.data.lane, 80),
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const writeLine = (payload: unknown) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
      };

      try {
        const result = await conductSetPlan(sanitizedReq);
        for (const step of result.steps) {
          writeLine({ type: "step", text: step });
        }

        const catalog = await queryCatalog();
        const byId = new Map(catalog.map((t) => [t.id, t]));
        const hydrated = result.plan.tracks
          .map((pt) => {
            const track = byId.get(pt.id);
            if (!track) return null;
            return {
              ...track,
              transition: pt.transition,
              overlapSec: pt.overlapSec,
              reason: pt.reason,
              rulesApplied: pt.rulesApplied,
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);

        writeLine({
          type: "plan",
          plan: result.plan,
          tracks: hydrated,
        });
      } catch (err) {
        writeLine({
          type: "error",
          message: err instanceof Error ? err.message : "Agent failure",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
