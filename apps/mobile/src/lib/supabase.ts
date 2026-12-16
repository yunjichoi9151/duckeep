// 앱의 Supabase 연결. 웹과 같은 프로젝트·같은 공개 키를 쓰고, 권한은 DB의 RLS가 지킨다.
// 로그인 상태는 기기 안(expo-sqlite의 localStorage)에 저장한다.
import "react-native-url-polyfill/auto";
import "expo-sqlite/localStorage/install";
import { AppState } from "react-native";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@duckeep/shared";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  throw new Error("apps/mobile/.env.local에 EXPO_PUBLIC_SUPABASE_URL과 EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY를 채워 주세요");
}

export const supabase = createClient<Database>(url, key, {
  auth: {
    storage: localStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// 앱이 앞에 있을 때만 로그인 토큰을 새로 고친다(한 번만 등록)
AppState.addEventListener("change", (state) => {
  if (state === "active") supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

/** Storage 공개 주소. 게시물 사진은 media, 자랑 사진은 brags 버킷 */
export function publicUrl(bucket: "media" | "brags", path: string | null | undefined): string | null {
  if (!path) return null;
  return `${url}/storage/v1/object/public/${bucket}/${path}`;
}

export const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL ?? "https://www.duckeep.com";
