import type { MetadataRoute } from "next";

// 폰에서 "홈 화면에 추가"했을 때의 이름·아이콘·색
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Duckeep",
    short_name: "Duckeep",
    description: "덕질템·굿즈·장소 추천 링크를 모아 보는 곳",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "ko",
    // 사이트 바탕(흰색)과 같은 색
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      // 안드로이드가 원·둥근 사각형으로 잘라 쓰는 아이콘: 가장자리까지 초록, 글자는 안쪽에
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
