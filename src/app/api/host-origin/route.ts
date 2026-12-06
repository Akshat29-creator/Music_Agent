import { NextResponse } from "next/server";
import { getLanOrigin, getPublicTunnelOrigin } from "@/lib/net/host-origin";

export const dynamic = "force-dynamic";

export async function GET() {
  const [publicUrl, lanOrigin] = await Promise.all([
    getPublicTunnelOrigin(),
    Promise.resolve(getLanOrigin()),
  ]);

  return NextResponse.json(
    {
      publicUrl,
      lanOrigin,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
