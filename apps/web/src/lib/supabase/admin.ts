// 시크릿 키 연결입니다. 방문·클릭·검색 기록(events)을 쓰는 것처럼 RLS를 넘어야 하는 서버 일에만 씁니다.
// 비밀 키(SUPABASE_SECRET_KEY)는 서버에만 있고, 브라우저로 절대 보내지 않습니다.
// "server-only" 덕분에 클라이언트 코드에서 이 파일을 불러오면 빌드가 실패합니다.
import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@duckeep/shared";

export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("SUPABASE_SECRET_KEY가 없습니다. apps/web/.env.local을 확인하세요.");
  }
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
