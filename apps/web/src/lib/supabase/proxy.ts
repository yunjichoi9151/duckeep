// 관리자·회원 화면 요청마다 로그인 토큰을 새로 고쳐 쿠키에 다시 써 줍니다.
// /admin은 운영자가 아니면 /admin/login으로 보냅니다. 회원 화면은 화면에서 확인합니다(lib/member.ts).
// 누구나 보는 화면(홈·게시물·일정)은 미리 만들어 두므로 이 코드를 거치지 않습니다.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAdminClaims } from "@duckeep/shared";
import { ADMIN_AUTH_COOKIE } from "./cookie-names";

const LOGIN_PATH = "/admin/login";
/** 로그인하기 전에도 열려야 하는 관리자 경로: 로그인 화면, 메일 링크가 돌아오는 곳 */
const PUBLIC_PATHS = [LOGIN_PATH, "/admin/auth/callback"];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { pathname, search } = request.nextUrl;
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      // 관리자 화면은 관리자 로그인 쿠키를, 회원 화면은 회원 로그인 쿠키를 새로 고친다
      ...(isAdminPath ? { cookieOptions: { name: ADMIN_AUTH_COOKIE } } : {}),
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          // 캐시 방지 헤더: 로그인 쿠키가 담긴 응답이 다른 사람에게 캐시되어 나가는 것을 막는다.
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // createServerClient와 getClaims 사이에 다른 코드를 넣지 않는다. (무작위 로그아웃의 원인이 된다)
  const { data } = await supabase.auth.getClaims();

  const isPublic = !isAdminPath || PUBLIC_PATHS.includes(pathname);

  if (!isPublic && !isAdminClaims(data?.claims)) {
    const url = request.nextUrl.clone();
    url.pathname = LOGIN_PATH;
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  return response;
}
