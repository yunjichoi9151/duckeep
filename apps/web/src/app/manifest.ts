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
    // 앱을 열 때 잠깐 보이는 시작 화면의 바탕. 안드로이드는 이 색 위에 아이콘(원으로 자른 것)을 올리므로,
    // 아이콘과 같은 초록으로 두면 화면 전체가 하나의 로고처럼 보인다(흰 바탕이면 초록 원만 작게 떠서 허전함)
    background_color: "#4CAF50",
    // 상단 상태 표시줄 색: 머리글과 같은 흰색
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      // 안드로이드가 원·둥근 사각형으로 잘라 쓰는 아이콘: 가장자리까지 초록, 글자는 안쪽에
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
