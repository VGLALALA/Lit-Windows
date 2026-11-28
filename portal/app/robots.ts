import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/util";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await siteUrl();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/me", "/go/", "/share/", "/login"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
