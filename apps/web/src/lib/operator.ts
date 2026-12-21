// 운영자 본인의 회원 계정인지(profiles.is_operator). 서버 전용: 관리 권한으로 읽는다
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export async function isOperatorMember(userId: string): Promise<boolean> {
  const { data } = await createAdminClient().from("profiles").select("is_operator").eq("id", userId).maybeSingle();
  return !!data?.is_operator;
}

/**
 * 운영자 본인의 회원 계정 id(관리자 화면에서 올린 일정의 '올린 사람'으로 쓴다. 내 정보 '올린 일정'에 모이게).
 * 운영자 회원 계정이 없으면 null(올린 사람 없이 저장)
 */
export async function operatorMemberId(): Promise<string | null> {
  const { data } = await createAdminClient().from("profiles").select("id").eq("is_operator", true).order("created_at").limit(1).maybeSingle();
  return data?.id ?? null;
}
