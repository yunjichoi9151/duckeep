import type { MetadataRoute } from "next";
import { getPopularTagNames, getSeriesList, getSitemapPosts } from "@/lib/content";

// 검색엔진용 주소 목록: 홈·지도·시리즈·태그·공개 게시물
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const [series, posts, tags] = await Promise.all([getSeriesList(), getSitemapPosts(), getPopularTagNames()]);
  return [
    { url: `${base}/` },
    { url: `${base}/map` },
    ...series.map((s) => ({ url: `${base}/${s.slug}` })),
    ...tags.map((t) => ({ url: `${base}/tag/${encodeURIComponent(t)}` })),
    ...posts.map((p) => ({ url: `${base}${p.path}`, lastModified: p.updatedAt })),
  ];
}
