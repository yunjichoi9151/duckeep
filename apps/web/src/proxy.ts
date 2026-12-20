import { NextResponse, type NextRequest } from "next/server";
import { refreshIfExpiring, updateSession } from "@/lib/supabase/proxy";

// 로그인을 쓰는 곳: 관리자 화면, 회원 화면(내 정보·가입 마무리·일정 올리기·고치기·자랑하기).
// 이 경로에서는 늘 로그인 토큰을 확인·갱신하고, 그 밖의 화면은 토큰이 곧 끝날 때만 갱신한다.
const SESSION_PATHS = [/^\/admin(\/|$)/, /^\/me(\/|$)/, /^\/welcome$/, /^\/schedule\/new$/, /^\/schedule\/[^/]+\/edit$/, /^\/goods\/new$/, /^\/goods\/[^/]+\/edit$/, /^\/recommend\/new$/, /^\/recommend\/[^/]+\/edit$/];

// 점검 모드(MAINTENANCE_MODE=1)에도 열려 있어야 하는 곳: 관리자 화면·로그인, 서버 작업(API·알림 cron), 점검 화면 자신
const MAINTENANCE_OPEN = [/^\/admin(\/|$)/, /^\/auth(\/|$)/, /^\/login(\/|$)/, /^\/api(\/|$)/, /^\/maintenance$/];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 점검 모드: 방문자 화면은 모두 점검 화면으로 바꿔 보여 준다(주소는 그대로, 503으로 검색엔진에 잠깐이라고 알린다)
  if (process.env.MAINTENANCE_MODE === "1" && !MAINTENANCE_OPEN.some((r) => r.test(pathname))) {
    const response = NextResponse.rewrite(new URL("/maintenance", request.url), { status: 503 });
    response.headers.set("Retry-After", "3600");
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  if (SESSION_PATHS.some((r) => r.test(pathname))) return updateSession(request);
  // 그 밖의 화면·API: 로그인 토큰이 곧 끝날 때만 여기서 새로 고친다(서버 컴포넌트에서 고치면 새 토큰이 버려져 로그인이 끊긴다)
  return refreshIfExpiring(request);
}

export const config = {
  // 정적 파일(빌드 결과·이미지·아이콘·서비스 워커 등)은 거치지 않는다
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|opengraph-image|manifest.webmanifest|sw.js|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|js|css|woff2?)$).*)"],
};
