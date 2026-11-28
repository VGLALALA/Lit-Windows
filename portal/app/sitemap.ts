import type { MetadataRoute } from "next";
import { q } from "@/lib/db";
import { siteUrl } from "@/lib/util";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await siteUrl();
  const [biz, posts] = await Promise.all([
    q(`select id, last_updated from businesses where not hidden`),
    q(`select id, created from board_posts where status = 'approved' order by created desc limit 200`),
  ]);
  return [
    { url: `${base}/`, changeFrequency: "hourly" },
    { url: `${base}/directory` },
    { url: `${base}/board` },
    { url: `${base}/needs` },
    ...biz.map((b: any) => ({ url: `${base}/b/${b.id}`, lastModified: b.last_updated })),
    ...posts.map((p: any) => ({ url: `${base}/board/${p.id}`, lastModified: p.created })),
  ];
}
