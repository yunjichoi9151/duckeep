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

/**
 * 로그인 토큰이 곧(1분 안) 끝나거나 이미 끝났는지 쿠키만 보고 판단한다(서버에 묻지 않는다).
 * 쿠키는 "base64-" + base64url(JSON) 이고, 길면 이름.0 · 이름.1 … 로 나뉘어 있다.
 */
function expiresSoon(request: NextRequest, name: string): boolean {
  const parts = request.cookies
    .getAll()
    .filter((c) => c.name === name || c.name.startsWith(`${name}.`))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  if (!parts.length) return false;
  try {
    let raw = parts.map((c) => c.value).join("");
    if (raw.startsWith("base64-")) raw = atob(raw.slice(7).replace(/-/g, "+").replace(/_/g, "/"));
    const session = JSON.parse(raw) as { access_token?: string; expires_at?: number };
    let exp = session.expires_at;
    if (!exp && session.access_token) {
      const payload = session.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      exp = (JSON.parse(atob(payload)) as { exp?: number }).exp;
    }
    return !exp || exp * 1000 - Date.now() < 60_000;
  } catch {
    // 읽을 수 없는 쿠키면 Supabase에 맡겨 정리한다
    return true;
  }
}

/**
 * 관리자·회원 화면이 아닌 곳(홈·일정·/api 등)에서도, 로그인 토큰이 곧 끝나면 여기서 미리 새로 고쳐 쿠키에 써 준다.
 * 서버 컴포넌트는 쿠키를 쓸 수 없어서, 거기서 토큰이 새로 고쳐지면 새 토큰이 저장되지 않고 버려진다.
 * 그러면 브라우저에 남은 옛 토큰이 이미 쓰인 토큰이 되어 다음 갱신 때 Supabase가 로그인 전체를 끊는다(갑자기 로그아웃).
 * 토큰이 넉넉하면 아무것도 하지 않는다(대부분의 요청).
 */
export async function refreshIfExpiring(request: NextRequest): Promise<NextResponse> {
  const memberCookie = `sb-${new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname.split(".")[0]}-auth-token`;
  const names = [memberCookie, ADMIN_AUTH_COOKIE].filter((n) => expiresSoon(request, n));
  let response = NextResponse.next({ request });
  for (const name of names) {
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
      cookieOptions: { name },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name: n, value }) => request.cookies.set(n, value));
          const prev = response;
          response = NextResponse.next({ request });
          prev.cookies.getAll().forEach((c) => response.cookies.set(c));
          cookiesToSet.forEach(({ name: n, value, options }) => response.cookies.set(n, value, options));
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    });
    await supabase.auth.getClaims();
  }
  return response;
}
