"use server";

// 스레드 아이디 인증. 회원이 계정 설정에서 코드를 받아 그 스레드 계정으로 덕킵 스레드에 DM을 보내면,
// 운영자가 DM의 보낸 계정과 코드를 확인하고 여기서 붙이거나(approveClaim) 돌려보낸다(rejectClaim).
// 같은 아이디는 회원 한 명에게만. 요청 없이 직접 붙이는 양식(setThreadsHandle)도 남겨 둔다.
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { text, type ActionState } from "@/lib/admin-form";
import { CONTENT_TAG } from "@/lib/supabase/public";
import { createOperatorClient } from "@/lib/supabase/server";
import { normalizeThreadsHandle } from "@/lib/threads";

export async function setThreadsHandle(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const nickname = text(fd, "nickname", 40);
  const handle = normalizeThreadsHandle(text(fd, "handle", 100));
  const errors: Record<string, string> = {};
  if (!nickname) errors.nickname = "활동명을 넣어 주세요";
  if (!handle) errors.handle = "스레드 아이디를 확인해 주세요(영문 소문자·숫자·. _)";
  if (Object.keys(errors).length) return { ok: false, errors };

  const supabase = await createOperatorClient();
  const { data: member } = await supabase.from("profiles").select("id").eq("nickname", nickname).maybeSingle();
  if (!member) return { ok: false, errors: { nickname: "이 활동명의 회원이 없어요" } };
  // 다른 회원에게 같은 아이디가 붙어 있으면 그쪽을 먼저 뗀다
  await supabase.from("profiles").update({ threads_handle: null, threads_verified_at: null }).eq("threads_handle", handle!).neq("id", member.id);
  const { error } = await supabase
    .from("profiles")
    .update({ threads_handle: handle, threads_verified_at: new Date().toISOString() })
    .eq("id", member.id);
  if (error) return { ok: false, message: "붙이지 못했어요. 잠시 후 다시 시도해 주세요" };
  updateTag(CONTENT_TAG);
  refresh();
  return { ok: true, message: `${nickname} 님에게 @${handle}을 붙였어요` };
}

export async function clearThreadsHandle(userId: string) {
  await requireAdmin();
  const supabase = await createOperatorClient();
  const { error } = await supabase.from("profiles").update({ threads_handle: null, threads_verified_at: null }).eq("id", userId);
  if (error) throw new Error("떼지 못했어요");
  updateTag(CONTENT_TAG);
  refresh();
}

/** 요청을 확인했다: 그 회원에게 아이디를 붙이고 요청을 지운다 */
export async function approveClaim(userId: string) {
  await requireAdmin();
  const supabase = await createOperatorClient();
  const { data: claim } = await supabase.from("threads_claims").select("handle").eq("user_id", userId).maybeSingle();
  if (!claim) throw new Error("요청이 없어요");
  await supabase.from("profiles").update({ threads_handle: null, threads_verified_at: null }).eq("threads_handle", claim.handle).neq("id", userId);
  const { error } = await supabase
    .from("profiles")
    .update({ threads_handle: claim.handle, threads_verified_at: new Date().toISOString() })
    .eq("id", userId);
  if (error) throw new Error("붙이지 못했어요");
  await supabase.from("threads_claims").delete().eq("user_id", userId);
  updateTag(CONTENT_TAG);
  refresh();
}

/** DM을 못 찾았거나 코드·보낸 계정이 맞지 않는다: 회원 화면에 "확인되지 않았어요"가 뜨고 다시 요청할 수 있다 */
export async function rejectClaim(userId: string) {
  await requireAdmin();
  const supabase = await createOperatorClient();
  const { error } = await supabase.from("threads_claims").update({ rejected_at: new Date().toISOString() }).eq("user_id", userId);
  if (error) throw new Error("처리하지 못했어요");
  refresh();
}

/** 이름 공개를 허락한 제보자 아이디 넣기: 가입하지 않아도 일정에 "@아이디 님이 제보해 준 일정"으로 보인다 */
export async function addReporterCredit(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const handle = normalizeThreadsHandle(text(fd, "handle", 100));
  if (!handle) return { ok: false, errors: { handle: "스레드 아이디를 확인해 주세요(영문 소문자·숫자·. _)" } };
  const supabase = await createOperatorClient();
  const { error } = await supabase.from("reporter_credits").upsert({ handle }, { onConflict: "handle", ignoreDuplicates: true });
  if (error) return { ok: false, message: "넣지 못했어요. 잠시 후 다시 시도해 주세요" };
  updateTag(CONTENT_TAG);
  refresh();
  return { ok: true, message: `@${handle}의 이름을 일정에 보이게 했어요` };
}

export async function removeReporterCredit(handle: string) {
  await requireAdmin();
  const supabase = await createOperatorClient();
  await supabase.from("reporter_credits").delete().eq("handle", handle);
  updateTag(CONTENT_TAG);
  refresh();
}
