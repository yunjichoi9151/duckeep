// 소셜 로그인이 끝나 로그인 쿠키가 생긴 뒤 어디로 보낼지 정한다(카카오 콜백과 네이버 콜백이 함께 쓴다).
// 활동명을 아직 안 정했으면 가입 마무리로, 정지된 회원이면 로그아웃시키고 알려 준다.
import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function afterSocialLogin(origin: string, next: string): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return `${origin}/login?error=link`;
  const { data: profile } = await supabase.from("profiles").select("banned_at").eq("id", id).maybeSingle();
  if (!profile) return `${origin}/welcome?next=${encodeURIComponent(next)}`;
  if (profile.banned_at) {
    await supabase.auth.signOut();
    return `${origin}/login?error=banned`;
  }
  return `${origin}${next}`;
}
