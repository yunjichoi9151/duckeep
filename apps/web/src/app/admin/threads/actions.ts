"use server";

// 스레드 아이디 인증. 회원이 문의하기로 요청하면 운영자가 확인하고 여기서 붙인다.
// 확인 방법(예): 그 스레드 계정으로 받은 DM이나 소개글로 본인인지 확인한다. 같은 아이디는 회원 한 명에게만.
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { text, type ActionState } from "@/lib/admin-form";
import { CONTENT_TAG } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { normalizeThreadsHandle } from "@/lib/threads";

export async function setThreadsHandle(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const nickname = text(fd, "nickname", 40);
  const handle = normalizeThreadsHandle(text(fd, "handle", 100));
  const errors: Record<string, string> = {};
  if (!nickname) errors.nickname = "활동명을 넣어 주세요";
  if (!handle) errors.handle = "스레드 아이디를 확인해 주세요(영문 소문자·숫자·. _)";
  if (Object.keys(errors).length) return { ok: false, errors };

  const supabase = await createClient();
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
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ threads_handle: null, threads_verified_at: null }).eq("id", userId);
  if (error) throw new Error("떼지 못했어요");
  updateTag(CONTENT_TAG);
  refresh();
}
