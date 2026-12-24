import type { MetadataRoute } from "next";
import appConfig from "@/app.config";
import { LEGAL_LINKS } from "@/lib/legal";

/** The landing page and legal texts: careers pages are shared by their owners, not listed here. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...LEGAL_LINKS.map((l) => l.href)].map((path) => ({ url: new URL(path, process.env.NEXT_PUBLIC_APP_URL || `https://${appConfig.domain}`).href }));
}
