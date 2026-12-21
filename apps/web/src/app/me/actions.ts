"use server";

// 회원 정보: 가입 마무리(활동명·만 14세 확인·약관 동의), 활동명 바꾸기, 탈퇴.
// 모든 저장은 로그인한 사람의 권한으로 하고, DB의 RLS가 자기 정보만 고치게 한 번 더 막는다.
import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { nicknameProblem, safeNextPath } from "@duckeep/shared";
import { text, type ActionState } from "@/lib/admin-form";
import { getViewer } from "@/lib/member";
import { createAdminClient } from "@/lib/supabase/admin";
import { CONTENT_TAG } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { normalizeThreadsHandle } from "@/lib/threads";

/** 활동명 규칙은 앱과 같이 쓴다(@duckeep/shared) */
const checkNickname = nicknameProblem;

/** 다른 회원이 인증한 스레드 아이디는 활동명으로 쓸 수 없다(그 사람인 척을 막으려고) */
async function takenByThreads(nickname: string, selfId: string): Promise<boolean> {
  const { data } = await createAdminClient().from("profiles").select("id").eq("threads_handle", nickname.toLowerCase()).neq("id", selfId).limit(1);
  return !!data?.length;
}
const TAKEN = "다른 회원이 인증한 스레드 아이디라 쓸 수 없어요";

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
  else if (await takenByThreads(nickname, viewer.id)) errors.nickname = TAKEN;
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
  if (await takenByThreads(nickname, viewer.id)) return { ok: false, errors: { nickname: TAKEN } };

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
 * 탈퇴: 자랑 사진·프로필 사진과 계정을 지운다. 계정을 지우면 회원 정보·저장·좋아요·신고 기록·실시간 소식도 함께 지워진다(DB의 on delete cascade).
 * 올린 일정 중 이미 공개된 것은 다른 회원이 저장해 두었을 수 있는 공개 정보라 작성자 표시만 지우고 남긴다(사진도 그 일정에 쓰인 것은 남긴다).
 * 공개 전(검토 중)이거나 숨긴 일정은 지운다.
 * 계정 삭제는 서버 비밀 키로만 할 수 있다. 운영자 계정은 여기서 지우지 않는다.
 */
export async function deleteAccount() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (viewer.isAdmin) throw new Error("운영자 계정은 대시보드에서 지워 주세요");

  const admin = createAdminClient();
  const { data: mine } = await admin.from("schedules").select("id, status, image_paths").eq("author_id", viewer.id);
  const kept = (mine ?? []).filter((r) => r.status === "published");
  const keptPhotos = new Set(kept.flatMap((r) => r.image_paths ?? []));
  if (kept.length) {
    const { error: keepError } = await admin.from("schedules").update({ author_id: null }).in("id", kept.map((r) => r.id));
    if (keepError) throw new Error("탈퇴하지 못했어요");
  }
  await admin.from("schedules").delete().eq("author_id", viewer.id);
  // 자랑 사진(내 폴더)도 지운다. 자랑글 자체는 계정을 지우면 함께 지워진다
  const { data: files } = await admin.storage.from("brags").list(viewer.id, { limit: 1000 });
  if (files?.length) await admin.storage.from("brags").remove(files.map((f) => `${viewer.id}/${f.name}`));
  const { data: schedulePhotos } = await admin.storage.from("media").list(`members/${viewer.id}`, { limit: 1000 });
  const dropPhotos = (schedulePhotos ?? []).map((f) => `members/${viewer.id}/${f.name}`).filter((path) => !keptPhotos.has(path));
  if (dropPhotos.length) await admin.storage.from("media").remove(dropPhotos);
  const { data: avatars } = await admin.storage.from("avatars").list(viewer.id, { limit: 100 });
  if (avatars?.length) await admin.storage.from("avatars").remove(avatars.map((f) => `${viewer.id}/${f.name}`));
  const { error } = await admin.auth.admin.deleteUser(viewer.id);
  if (error) throw new Error("탈퇴하지 못했어요");
  const supabase = await createClient();
  await supabase.auth.signOut();
  updateTag(CONTENT_TAG);
  // 홈으로 보내기는 화면이 한다(브라우저에 남은 로그인 정보도 지운 뒤에 옮겨야 머리글 메뉴가 로그인한 채로 남지 않는다)
}

// ───────── 프로필 사진 ─────────
// 브라우저가 정사각형으로 줄인 사진(JPEG)을 서버가 받아 지금 로그인한 회원 폴더(avatars/회원 id/)에 올린다.
// 브라우저 쪽 로그인 정보가 다른 탭의 계정 전환 등으로 어긋나도 서버 쿠키 기준이라 늘 맞는 폴더에 올라간다. 전 사진은 지운다.

const AVATAR_MAX_BYTES = 1024 * 1024;

export async function setAvatar(fd: FormData | null) {
  const viewer = await getViewer();
  if (!viewer?.profile) redirect("/login?next=/me/settings");
  const supabase = await createClient();
  let path: string | null = null;
  const file = fd?.get("photo");
  if (file instanceof File) {
    if (file.type !== "image/jpeg" || file.size === 0 || file.size > AVATAR_MAX_BYTES) throw new Error("사진을 올리지 못했어요");
    path = `${viewer.id}/${crypto.randomUUID()}.jpg`;
    const { error: upError } = await supabase.storage.from("avatars").upload(path, file, { contentType: "image/jpeg" });
    if (upError) throw new Error("사진을 올리지 못했어요");
  } else if (fd) {
    throw new Error("사진을 골라 주세요");
  }
  const { data: before } = await supabase.from("profiles").select("avatar_path").eq("id", viewer.id).maybeSingle();
  const { error } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", viewer.id);
  if (error) {
    if (path) await supabase.storage.from("avatars").remove([path]);
    throw new Error("저장하지 못했어요");
  }
  if (before?.avatar_path && before.avatar_path !== path) await supabase.storage.from("avatars").remove([before.avatar_path]);
  updateTag(CONTENT_TAG);
  refresh();
}

// ───────── 스레드 아이디 인증(선택) ─────────
// 회원이 아이디를 넣으면 일회용 코드(DK-XXXXXX)를 만든다 → 회원이 그 스레드 계정으로 덕킵 스레드 계정에 코드를 DM 보낸다
// → 운영자가 DM을 보고 관리 > 스레드 인증에서 붙인다. 회원은 떼기만 할 수 있다(DB 트리거).

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 헷갈리는 0·O·1·I 뺌

export async function requestThreadsCode(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (!viewer?.profile) redirect("/login?next=/me/settings");
  if (viewer.profile.banned) return { ok: false, message: "이용이 정지된 계정이에요" };
  const handle = normalizeThreadsHandle(text(fd, "handle", 100));
  if (!handle) return { ok: false, errors: { handle: "스레드 아이디를 확인해 주세요(영문 소문자·숫자·. _)" } };
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  const code = `DK-${[...bytes].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join("")}`;
  const supabase = await createClient();
  const { error } = await supabase
    .from("threads_claims")
    .upsert({ user_id: viewer.id, handle, code, requested_at: new Date().toISOString(), rejected_at: null, created_at: new Date().toISOString() });
  if (error) return { ok: false, message: "코드를 만들지 못했어요. 잠시 후 다시 시도해 주세요" };
  refresh();
  return { ok: true };
}

/** 인증 요청을 거둔다(코드도 함께 없어진다) */
export async function cancelThreadsClaim() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/me/settings");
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
