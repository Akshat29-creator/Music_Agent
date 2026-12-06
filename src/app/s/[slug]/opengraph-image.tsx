import { ImageResponse } from "next/og";
import { getSetBySlug } from "@/lib/db/sets-repo";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const saved = await getSetBySlug(slug);
  const title = saved?.name ?? "CueClub Live Party Set";
  const lane = saved?.lane ?? "punjabi:party";
  const topTracks = saved?.tracks.slice(0, 3) ?? [];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px",
          background:
            "radial-gradient(circle at 20% 20%, rgba(34,211,238,0.28), #07070b 65%)",
          color: "#f6f6fb",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#22d3ee" }}>
            CUECLUB · THE AUX, HANDLED.
          </div>
          <div
            style={{
              fontSize: 22,
              padding: "8px 20px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.2)",
              color: "#b8b8cc",
            }}
          >
            {lane}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.05 }}>
            {title}
          </div>
          <div style={{ fontSize: 26, color: "#b8b8cc" }}>
            {saved
              ? `${saved.tracks.length} hook-to-hook tracks · ${saved.fireCount} fires`
              : "Endless Hook-to-Hook AI DJ Mix"}
          </div>
        </div>

        <div style={{ display: "flex", gap: 16 }}>
          {topTracks.map((t) => (
            <div
              key={t.id}
              style={{
                padding: "12px 20px",
                borderRadius: 16,
                background: "rgba(255,255,255,0.08)",
                fontSize: 20,
              }}
            >
              {t.title} — {t.artist}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
