import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 모노레포의 TypeScript 패키지를 그대로 가져다 쓰기 위한 설정
  transpilePackages: ["@duckeep/shared"],
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // 사진은 Supabase Storage(공개 버킷)에서만 불러온다
    remotePatterns: [{ protocol: "https", hostname: "lukkomyxznkuqonsxbqm.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },
};

export default nextConfig;
