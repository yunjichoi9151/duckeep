"use server";

// 스레드 아이디 인증 확인. 운영자가 그 회원의 스레드 프로필을 직접 열어 소개글에 코드가 있는지 보고 승인·반려한다.
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { CONTENT_TAG } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";

export async function approveThreadsClaim(userId: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { data: claim } = await supabase.from("threads_claims").select("handle").eq("user_id", userId).maybeSingle();
  if (!claim) throw new Error("요청이 없어요");
  // 다른 회원이 같은 아이디로 인증돼 있으면 그쪽을 먼저 뗀다(아이디는 회원 한 명에게만)
  await supabase.from("profiles").update({ threads_handle: null, threads_verified_at: null }).eq("threads_handle", claim.handle).neq("id", userId);
  const { error } = await supabase
    .from("profiles")
    .update({ threads_handle: claim.handle, threads_verified_at: new Date().toISOString() })
    .eq("id", userId);
  if (error) throw new Error("승인하지 못했어요");
  await supabase.from("threads_claims").delete().eq("user_id", userId);
  updateTag(CONTENT_TAG);
  refresh();
}

export async function rejectThreadsClaim(userId: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("threads_claims")
    .update({ requested_at: null, rejected_at: new Date().toISOString() })
    .eq("user_id", userId);
  if (error) throw new Error("반려하지 못했어요");
  refresh();
}
