"use server";

// 회원 정보: 가입 마무리(활동명·만 14세 확인·약관 동의), 활동명 바꾸기, 탈퇴.
// 모든 저장은 로그인한 사람의 권한으로 하고, DB의 RLS가 자기 정보만 고치게 한 번 더 막는다.
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import { safeNextPath } from "@duckeep/shared";
import { text, type ActionState } from "@/lib/admin-form";
import { NICKNAME_PATTERN } from "@/lib/login-config";
import { getViewer } from "@/lib/member";
import { normalizeThreadsHandle } from "@/lib/threads";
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
// 소개글 코드 + 운영자 확인. 메타 API는 비즈니스 인증이 있어야 써서, 프로필을 자동으로 읽지 않는다(메타 약관상 허락 없는 수집 금지).

function newThreadsCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 헷갈리는 0·O·1·I 뺌
  const bytes = randomBytes(6);
  return `DK-${[...bytes].map((b) => chars[b % chars.length]).join("")}`;
}

/** 아이디를 넣으면 새 코드를 만든다(다시 넣으면 코드가 바뀐다) */
export async function startThreadsClaim(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (!viewer?.profile) redirect("/login?next=/me");
  if (viewer.profile.banned) return { ok: false, message: "이용이 정지된 계정이에요" };
  const handle = normalizeThreadsHandle(text(fd, "handle", 100));
  if (!handle) return { ok: false, errors: { handle: "스레드 아이디를 확인해 주세요(영문 소문자·숫자·. _)" } };

  const supabase = await createClient();
  const { data: taken } = await supabase.from("profiles").select("id").eq("threads_handle", handle).neq("id", viewer.id).maybeSingle();
  if (taken) return { ok: false, errors: { handle: "다른 회원이 이미 인증한 아이디예요" } };

  const { error } = await supabase
    .from("threads_claims")
    .upsert(
      { user_id: viewer.id, handle, code: newThreadsCode(), requested_at: null, rejected_at: null },
      { onConflict: "user_id" },
    );
  if (error) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };
  refresh();
  return { ok: true, message: "코드를 만들었어요. 소개글에 넣고 확인을 요청해 주세요" };
}

/** 소개글에 코드를 넣었다고 알린다 → 운영자 확인 목록에 올라간다 */
export async function requestThreadsCheck() {
  const viewer = await getViewer();
  if (!viewer?.profile) redirect("/login?next=/me");
  const supabase = await createClient();
  const { error } = await supabase
    .from("threads_claims")
    .update({ requested_at: new Date().toISOString(), rejected_at: null })
    .eq("user_id", viewer.id);
  if (error) throw new Error("요청하지 못했어요");
  refresh();
}

/** 진행 중인 요청을 그만둔다 */
export async function cancelThreadsClaim() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/me");
  const supabase = await createClient();
  await supabase.from("threads_claims").delete().eq("user_id", viewer.id);
  refresh();
}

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
