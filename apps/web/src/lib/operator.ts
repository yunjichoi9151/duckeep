// 운영자 본인의 회원 계정인지(profiles.is_operator). 서버 전용: 관리 권한으로 읽는다
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export async function isOperatorMember(userId: string): Promise<boolean> {
  const { data } = await createAdminClient().from("profiles").select("is_operator").eq("id", userId).maybeSingle();
  return !!data?.is_operator;
}
