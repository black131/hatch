import type { MetadataRoute } from "next";
import appConfig from "@/app.config";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_APP_URL || `https://${appConfig.domain}`;
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/", "/dashboard", "/candidates", "/jobs", "/interviews", "/careers", "/analytics", "/settings"] },
    sitemap: new URL("/sitemap.xml", base).href,
  };
}
