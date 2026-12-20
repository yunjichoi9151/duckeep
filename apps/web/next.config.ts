import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 모노레포의 TypeScript 패키지를 그대로 가져다 쓰기 위한 설정
  transpilePackages: ["@duckeep/shared"],
  cacheComponents: true,
  // 배포마다 바뀌는 값. 열어 둔 화면이 옛 배포인지 알아채 새로 불러오는 데 쓴다(components/version-watcher.tsx)
  env: { NEXT_PUBLIC_BUILD_ID: process.env.DEPLOY_ID ?? process.env.COMMIT_REF ?? String(Date.now()) },
  partialPrefetching: true,
  // 프로필 소개란에 걸 짧은 주소. 들어온 경로를 utm_source로 붙여 홈으로 보낸다(주소창의 utm_source는 들어온 뒤 지운다)
  async redirects() {
    return [
      { source: "/threads", destination: "/?utm_source=threads", permanent: false },
      { source: "/insta", destination: "/?utm_source=instagram", permanent: false },
    ];
  },
  images: {
    // 사진은 Supabase Storage(공개 버킷)에서만 불러온다
    remotePatterns: [{ protocol: "https", hostname: "lukkomyxznkuqonsxbqm.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },
};

export default nextConfig;
