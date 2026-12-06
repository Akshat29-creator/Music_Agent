import type { MetadataRoute } from "next";
import { SEO_LANES } from "@/lib/seo/lanes";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, priority: 1 },
    { url: `${baseUrl}/play`, lastModified: now, priority: 0.9 },
    { url: `${baseUrl}/studio`, lastModified: now, priority: 0.8 },
    { url: `${baseUrl}/songs`, lastModified: now, priority: 0.9 },
  ];

  const laneRoutes: MetadataRoute.Sitemap = SEO_LANES.map((lane) => ({
    url: `${baseUrl}/songs/${lane.slug}`,
    lastModified: now,
    priority: 0.8,
  }));

  return [...staticRoutes, ...laneRoutes];
}
