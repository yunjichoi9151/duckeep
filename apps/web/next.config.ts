import type { NextConfig } from "next";

// 배포마다 바뀌는 값(Netlify 배포 id → 커밋 → 빌드 시각)
const BUILD_ID = process.env.DEPLOY_ID ?? process.env.COMMIT_REF ?? String(Date.now());

const nextConfig: NextConfig = {
  // 새 배포가 나간 뒤 옛 배포로 열어 둔 화면이 화면을 옮기거나 새로 받을 때, 서버가 다른 배포임을 알려 페이지를 통째로 새로 불러오게 한다.
  // (이게 없으면 옛 화면이 새 배포의 데이터·파일을 섞어 받다가 "화면을 불러오지 못했어요"가 뜬다)
  deploymentId: BUILD_ID,
  // 모노레포의 TypeScript 패키지를 그대로 가져다 쓰기 위한 설정
  transpilePackages: ["@duckeep/shared"],
  cacheComponents: true,
  // 배포마다 바뀌는 값. 열어 둔 화면이 옛 배포인지 알아채 새로 불러오는 데 쓴다(components/version-watcher.tsx)
  env: { NEXT_PUBLIC_BUILD_ID: BUILD_ID },
  // partialPrefetching(화면 틀만 미리 받기)은 끈다: Netlify에서 아직 바뀐 일정 화면으로 옮길 때 서버가 틀만 보내고 내용을 안 보내
  // "화면을 불러오지 못했어요"(React 412, 응답이 끊김)가 났다. 켜면 x-nextjs-postponed 응답이 와서 화면이 끝까지 못 그려진다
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
