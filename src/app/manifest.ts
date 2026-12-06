import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CueClub — The aux, handled.",
    short_name: "CueClub",
    description:
      "AI party-DJ web app that drops every track at its hook and crossfades endlessly.",
    start_url: "/",
    display: "standalone",
    background_color: "#07070b",
    theme_color: "#22d3ee",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
