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

/**
 * 관리자 로그인 상태. 토큰 서명을 검증한 값이다.
 *   admin: 운영자 로그인 완료 / mfa: 운영자이고 비밀번호·메일로는 들어왔지만 인증 앱 코드 확인이 남음 / null: 아님
 * 인증 앱을 등록한 계정은 코드 확인(aal2)까지 해야 운영자로 본다(DB의 is_admin()도 같은 규칙).
 */
export async function getAdminState(): Promise<{ state: "admin"; id: string; email: string | null } | { state: "mfa" } | null> {
  const supabase = await createOperatorClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub || !isAdminClaims(claims)) return null;
  if (claims.aal !== "aal2") {
    // 코드 확인 전이면 인증 앱을 등록했는지 본다(등록 안 했으면 지금처럼 통과)
    const { data: factors } = await supabase.auth.mfa.listFactors();
    if (factors?.totp.some((f) => f.status === "verified")) return { state: "mfa" };
  }
  return { state: "admin", id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
}

/** 운영자로 로그인했으면 그 사용자 id와 이메일, 아니면 null(인증 앱 코드 확인 전이면 null) */
export async function getAdmin(): Promise<{ id: string; email: string | null } | null> {
  const s = await getAdminState();
  return s?.state === "admin" ? { id: s.id, email: s.email } : null;
}
