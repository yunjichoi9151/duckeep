// 로그인한 사람으로 읽고 쓰는 Supabase 연결(서버 컴포넌트·서버 액션·라우트). 요청마다 새로 만든다.
//   createClient: 회원(카카오·네이버) 로그인 쿠키
//   createOperatorClient: 관리자 로그인 쿠키(따로 담아서, 같은 브라우저에서 회원·관리자 로그인이 서로 지우지 않는다)
// 방문자 화면은 public.ts를 쓴다.
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { isAdminClaims, type Database } from "@duckeep/shared";
import { ADMIN_AUTH_COOKIE } from "./cookie-names";

/** 회원 로그인으로 연결 */
export async function createClient() {
  return connect();
}

/** 관리자 로그인으로 연결(관리자 화면·관리자 서버 동작) */
export async function createOperatorClient() {
  return connect(ADMIN_AUTH_COOKIE);
}

async function connect(cookieName?: string) {
  // 로그인 정보를 읽을 때 Supabase가 Date.now()로 만료를 확인한다.
  // 미리 만들어 두는 화면에 섞이지 않도록, 요청이 들어온 뒤에만 실행되게 한다.
  await connection();
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      ...(cookieName ? { cookieOptions: { name: cookieName } } : {}),
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // 서버 컴포넌트에서는 쿠키를 쓸 수 없습니다. 토큰 갱신은 proxy.ts가 맡으므로 무시해도 됩니다.
          }
        },
      },
    },
  );
}

/** 운영자로 로그인했으면 그 사용자 id와 이메일, 아니면 null. 토큰 서명을 검증한 값이다. */
export async function getAdmin(): Promise<{ id: string; email: string | null } | null> {
  const supabase = await createOperatorClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub || !isAdminClaims(claims)) return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
}
