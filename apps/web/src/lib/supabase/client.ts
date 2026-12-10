// 브라우저(클라이언트 컴포넌트)에서 쓰는 Supabase 연결입니다.
// 공개 키(publishable)만 씁니다. 데이터 보호는 DB의 RLS 정책이 맡습니다.
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@duckeep/shared";

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
