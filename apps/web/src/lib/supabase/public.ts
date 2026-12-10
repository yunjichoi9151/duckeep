// 쿠키 없이 공개 데이터만 읽는 연결입니다. 'use cache' 안에서 쓸 수 있습니다.
// 방문자가 보는 화면(홈·게시물·지도)은 이 연결로 읽고, 운영자가 고치면 캐시 태그로 새로 고칩니다.
import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@duckeep/shared";

export function createPublicClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

/** 공개 데이터 캐시 태그. 운영자 화면에서 저장하면 updateTag(CONTENT_TAG)로 지운다 */
export const CONTENT_TAG = "content";

/** Storage 공개 주소 */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${path}`;
}
