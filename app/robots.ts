import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://arena-live-ruddy.vercel.app/sitemap.xml",
    host: "https://arena-live-ruddy.vercel.app",
  };
}
