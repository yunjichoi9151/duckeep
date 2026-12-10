import type { MetadataRoute } from "next";

// 관리 화면·기록용 주소·검색 결과·문의는 검색엔진에 올리지 않는다
export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/search", "/contact"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
