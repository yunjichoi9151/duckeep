import type { MetadataRoute } from "next";
import { getPopularTagNames, getSchedules, getSeriesList, getSitemapPosts } from "@/lib/content";

// 검색엔진용 주소 목록: 홈·지도·일정·시리즈·태그·공개 게시물·일정
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const [series, posts, tags, schedules] = await Promise.all([getSeriesList(), getSitemapPosts(), getPopularTagNames(), getSchedules()]);
  return [
    { url: `${base}/` },
    { url: `${base}/map` },
    { url: `${base}/schedule` },
    { url: `${base}/goods` },
    { url: `${base}/terms` },
    ...series.map((s) => ({ url: `${base}/${s.slug}` })),
    ...tags.map((t) => ({ url: `${base}/tag/${encodeURIComponent(t)}` })),
    ...posts.map((p) => ({ url: `${base}${p.path}`, lastModified: p.updatedAt })),
    ...schedules.map((s) => ({ url: `${base}${s.href}` })),
  ];
}
