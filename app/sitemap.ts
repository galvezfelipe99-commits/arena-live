import type { MetadataRoute } from "next";

const SITE_URL = "https://arena-live-ruddy.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/ranking`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/bracket`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/judge`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
    { url: `${SITE_URL}/vote`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
    { url: `${SITE_URL}/admin`, lastModified: now, changeFrequency: "weekly", priority: 0.4 },
  ];
}
