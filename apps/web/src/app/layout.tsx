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
  // 폰 브라우저 주소창 색. 바탕(연한 초록, 옷본 brand-50)과 맞춘다
  themeColor: "#f0faf0",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // 기기의 다크 모드와 상관없이 늘 밝은 화면(옷본 토큰의 라이트 값)으로 보여 준다
    <html lang="ko" data-mode="light">
      <body>
        <Providers>
          <SourceKeeper />
          {children}
        </Providers>
      </body>
    </html>
  );
}
