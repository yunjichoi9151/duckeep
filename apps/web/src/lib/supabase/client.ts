// 브라우저(클라이언트 컴포넌트)에서 쓰는 Supabase 연결입니다.
// 공개 키(publishable)만 씁니다. 데이터 보호는 DB의 RLS 정책이 맡습니다.
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@duckeep/shared";
import { ADMIN_AUTH_COOKIE } from "./cookie-names";

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}

let operator: ReturnType<typeof createBrowserClient<Database>> | null = null;

/** 관리자 화면용: 관리자 로그인 쿠키(회원 로그인과 따로)로 연결한다. 회원용과 섞이지 않게 기본 공유 연결을 쓰지 않는다 */
export function createOperatorClient() {
  operator ??= createBrowserClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    isSingleton: false,
    cookieOptions: { name: ADMIN_AUTH_COOKIE },
  });
  return operator;
}
