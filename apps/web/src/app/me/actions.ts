"use server";

// 회원 정보: 가입 마무리(활동명·만 14세 확인·약관 동의), 활동명 바꾸기, 탈퇴.
// 모든 저장은 로그인한 사람의 권한으로 하고, DB의 RLS가 자기 정보만 고치게 한 번 더 막는다.
import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { safeNextPath } from "@duckeep/shared";
import { text, type ActionState } from "@/lib/admin-form";
import { NICKNAME_PATTERN } from "@/lib/login-config";
import { getViewer } from "@/lib/member";
import { createAdminClient } from "@/lib/supabase/admin";
import { CONTENT_TAG } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";

/** 다른 사람이 오해할 만한 활동명(운영자·덕킵 사칭)은 막는다 */
const RESERVED = /덕킵|duckeep|운영자|관리자|admin|official|공식/i;

function checkNickname(nickname: string): string | null {
  if (!NICKNAME_PATTERN.test(nickname)) return "2~20자의 한글·영문·숫자와 . _ - 만 쓸 수 있어요";
  if (RESERVED.test(nickname)) return "운영자로 오해할 수 있는 이름은 쓸 수 없어요";
  return null;
}

export async function createProfile(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  const next = safeNextPath(text(fd, "next", 300), "/me");
  if (viewer.profile) redirect(next);
  if (!viewer.social) return { ok: false, message: "카카오나 네이버로 로그인한 계정만 회원이 될 수 있어요" };

  const errors: Record<string, string> = {};
  const nickname = text(fd, "nickname", 40);
  const bad = checkNickname(nickname);
  if (bad) errors.nickname = bad;
  if (fd.get("age") == null) errors.age = "만 14세 이상만 가입할 수 있어요";
  if (fd.get("terms") == null) errors.terms = "이용약관과 개인정보 처리방침에 동의해 주세요";
  if (Object.keys(errors).length) return { ok: false, errors, message: "입력한 내용을 확인해 주세요" };

  const supabase = await createClient();
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("profiles")
    .insert({ id: viewer.id, nickname, age_confirmed_at: now, terms_agreed_at: now });
  if (error?.code === "23505") return { ok: false, errors: { nickname: "이미 쓰는 활동명이에요" } };
  if (error) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };
  redirect(next);
}

export async function updateNickname(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (!viewer?.profile) redirect("/login");
  const nickname = text(fd, "nickname", 40);
  const bad = checkNickname(nickname);
  if (bad) return { ok: false, errors: { nickname: bad } };
  if (nickname === viewer.profile.nickname) return { ok: true, message: "그대로예요" };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ nickname }).eq("id", viewer.id);
  if (error?.code === "23505") return { ok: false, errors: { nickname: "이미 쓰는 활동명이에요" } };
  if (error) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };
  updateTag(CONTENT_TAG); // 일정 화면의 '올린 사람'
  return { ok: true, message: "활동명을 바꿨어요" };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

/**
 * 탈퇴: 올린 일정·자랑 사진과 계정을 지운다. 계정을 지우면 회원 정보·저장·좋아요·신고 기록도 함께 지워진다(DB의 on delete cascade).
 * 계정 삭제는 서버 비밀 키로만 할 수 있다. 운영자 계정은 여기서 지우지 않는다.
 */
export async function deleteAccount() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (viewer.isAdmin) throw new Error("운영자 계정은 대시보드에서 지워 주세요");

  const admin = createAdminClient();
  await admin.from("schedules").delete().eq("author_id", viewer.id);
  // 자랑 사진(내 폴더)도 지운다. 자랑글 자체는 계정을 지우면 함께 지워진다
  const { data: files } = await admin.storage.from("brags").list(viewer.id, { limit: 1000 });
  if (files?.length) await admin.storage.from("brags").remove(files.map((f) => `${viewer.id}/${f.name}`));
  const { error } = await admin.auth.admin.deleteUser(viewer.id);
  if (error) throw new Error("탈퇴하지 못했어요");
  const supabase = await createClient();
  await supabase.auth.signOut();
  updateTag(CONTENT_TAG);
  redirect("/");
}

// ───────── 스레드 아이디 인증(선택) ─────────
// 원하는 회원은 문의하기로 요청하고, 운영자가 관리 > 스레드 인증에서 붙인다. 회원은 떼기만 할 수 있다(DB 트리거).

/** 인증한 스레드 아이디를 내 정보에서 뗀다 */
export async function removeThreadsHandle() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/me");
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ threads_handle: null, threads_verified_at: null }).eq("id", viewer.id);
  if (error) throw new Error("떼지 못했어요");
  updateTag(CONTENT_TAG);
  refresh();
}
