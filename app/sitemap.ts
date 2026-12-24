import type { MetadataRoute } from "next";
import appConfig from "@/app.config";

/** Only the landing page: careers pages are shared by their owners, not listed here. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: new URL("/", process.env.NEXT_PUBLIC_APP_URL || `https://${appConfig.domain}`).href }];
}
