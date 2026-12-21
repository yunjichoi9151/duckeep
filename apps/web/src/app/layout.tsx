import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
// Duckeep 브랜드 토큰(옷본). 값을 바꾸려면 otbon.config.json을 고치고 pnpm otbon:build
import "../../otbon/dist/css/tokens.css";
import "@otbon/react/styles.css";
import "./globals.css";
import { SourceKeeper } from "@/components/source-keeper";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: { default: "Duckeep", template: "%s · Duckeep" },
  description: "덕질템·굿즈·장소 추천 링크를 모아 보는 곳",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  applicationName: "Duckeep",
  // 공유 미리보기 기본값. 게시물은 대표 사진으로 바꿔 쓴다(app/opengraph-image.png가 기본 그림)
  openGraph: { siteName: "Duckeep", locale: "ko_KR", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // 폰 브라우저 주소창 색. 바탕(흰색)과 맞춘다
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // 기기의 다크 모드와 상관없이 늘 밝은 화면(옷본 토큰의 라이트 값)으로 보여 준다
    // data-fav: 이 기기에 관심 작품이 있으면 첫 화면을 그리기 전에 붙인다(아래 script). 서버는 관심 작품을 몰라서
    // 관심 작품 순서로 바뀌는 칸(홈 작품 칩·이번 주 일정)은 화면이 살아날 때까지 잠깐 비워 둔다(다른 것이 떴다가 바뀌어 보이지 않게)
    <html lang="ko" data-mode="light" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var f=JSON.parse(localStorage.getItem("duckeep:favorite-tags")||"[]");if(Array.isArray(f)&&f.length)document.documentElement.setAttribute("data-fav","")}catch(e){}`,
          }}
        />
      </head>
      <body>
        <Providers>
          <SourceKeeper />
          {children}
        </Providers>
      </body>
    </html>
  );
}
