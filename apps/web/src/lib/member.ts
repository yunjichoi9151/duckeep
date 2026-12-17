// 지금 로그인한 사람(회원·운영자)을 확인한다. 회원 화면과 회원 서버 동작에서 쓴다.
import "server-only";
import { redirect } from "next/navigation";
import { isAdminClaims } from "@duckeep/shared";
import { isSocialLogin } from "@/lib/login-config";
import { avatarUrl } from "@/lib/avatar";
import { createClient } from "@/lib/supabase/server";

export type Viewer = {
  id: string;
  isAdmin: boolean;
  /** 활동명을 정하기 전(가입 마무리 전)이면 null */
  profile: { nickname: string; banned: boolean; createdAt: string; threadsHandle: string | null; avatarUrl: string | null } | null;
  /** 카카오·네이버(·스레드)로 로그인했는지(이메일 계정은 회원이 될 수 없다) */
  social: boolean;
};

/** 로그인했으면 그 사람, 아니면 null. 토큰 서명을 확인한 값이다 */
export async function getViewer(): Promise<Viewer | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("nickname, banned_at, created_at, threads_handle, avatar_path")
    .eq("id", claims.sub)
    .maybeSingle();
  return {
    id: claims.sub,
    isAdmin: isAdminClaims(claims),
    social: isSocialLogin(claims.app_metadata),
    profile: profile
      ? {
          nickname: profile.nickname,
          banned: !!profile.banned_at,
          createdAt: profile.created_at,
          threadsHandle: profile.threads_handle,
          avatarUrl: avatarUrl(profile.avatar_path),
        }
      : null,
  };
}

/** 회원만 들어오는 화면. 로그인 전이면 로그인으로, 활동명을 안 정했으면 가입 마무리로 보낸다 */
export async function requireMember(next: string) {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!viewer.profile) redirect(viewer.social ? `/welcome?next=${encodeURIComponent(next)}` : "/login");
  return viewer as Viewer & { profile: NonNullable<Viewer["profile"]> };
}
