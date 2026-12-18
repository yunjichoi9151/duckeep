"use server";

// 일정의 현장 소식·다녀온 후기. 읽기는 누구나(가려지지 않은 것), 남기기·지우기는 로그인한 회원.
// 횟수·사진 경로·공개된 일정인지는 DB가 한 번 더 막는다(현장 소식은 같은 일정에 10분에 한 번, 하루 30개).
import { avatarUrl } from "@/lib/avatar";
import { bragPhotoUrl } from "@/lib/brag";
import { getViewer } from "@/lib/member";
import { LIVE_HOURS, NOTE_STATES, REVIEW_PHOTOS, type NoteState, type ScheduleNote } from "@/lib/schedule-notes";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; message: string };

export async function loadScheduleNotes(scheduleId: number): Promise<{ live: ScheduleNote[]; reviews: ScheduleNote[] }> {
  const supabase = await createClient();
  const viewer = await getViewer();
  const since = new Date(Date.now() - LIVE_HOURS * 3600_000).toISOString();
  const cols = "id, kind, state, body, photo_paths, created_at, author_id, moderated_at";
  const [live, reviews] = await Promise.all([
    supabase.from("schedule_notes").select(cols).eq("schedule_id", scheduleId).eq("kind", "live").gte("created_at", since).is("moderated_at", null).order("created_at", { ascending: false }).limit(20),
    supabase.from("schedule_notes").select(cols).eq("schedule_id", scheduleId).eq("kind", "review").is("moderated_at", null).order("created_at", { ascending: false }).limit(30),
  ]);
  const rows = [...(live.data ?? []), ...(reviews.data ?? [])];
  const ids = [...new Set(rows.map((r) => r.author_id))];
  const { data: authors } = ids.length
    ? await supabase.from("profiles").select("id, nickname, threads_handle, avatar_path").in("id", ids)
    : { data: [] };
  const byId = new Map((authors ?? []).map((a) => [a.id, a]));
  const toNote = (r: (typeof rows)[number]): ScheduleNote => {
    const a = byId.get(r.author_id);
    return {
      id: r.id,
      kind: r.kind as ScheduleNote["kind"],
      state: (r.state as NoteState | null) ?? null,
      body: r.body,
      photoUrls: r.photo_paths.map(bragPhotoUrl),
      createdAt: r.created_at,
      author: { nickname: a?.nickname ?? "탈퇴한 회원", threads: a?.threads_handle ?? null, avatarUrl: avatarUrl(a?.avatar_path) },
      mine: viewer?.id === r.author_id,
    };
  };
  return { live: (live.data ?? []).map(toNote), reviews: (reviews.data ?? []).map(toNote) };
}

export async function addScheduleNote(input: {
  scheduleId: number;
  kind: "live" | "review";
  state: string | null;
  body: string;
  photoPaths: string[];
}): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, message: "로그인한 회원만 남길 수 있어요" };
  if (!viewer.profile) return { ok: false, message: "활동명을 정한 뒤 남길 수 있어요" };
  if (viewer.profile.banned) return { ok: false, message: "이용이 정지된 계정이에요" };
  const body = input.body.trim();
  const live = input.kind === "live";
  const state = live && input.state && input.state in NOTE_STATES ? input.state : null;
  const photos = live ? [] : input.photoPaths.filter((p) => p.startsWith(`${viewer.id}/`)).slice(0, REVIEW_PHOTOS);
  if (live && !state && !body) return { ok: false, message: "상태를 고르거나 한 줄을 적어 주세요" };
  if (!live && !body && !photos.length) return { ok: false, message: "후기를 적거나 사진을 올려 주세요" };
  if (body.length > (live ? 100 : 500)) return { ok: false, message: live ? "100자까지 적을 수 있어요" : "500자까지 적을 수 있어요" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("schedule_notes")
    .insert({ schedule_id: input.scheduleId, kind: input.kind, state, body, photo_paths: photos });
  if (error?.message.includes("10분") || error?.message.includes("하루에") || error?.message.includes("공개된 일정")) {
    return { ok: false, message: error.message };
  }
  if (error) return { ok: false, message: "남기지 못했어요. 잠시 후 다시 시도해 주세요" };
  return { ok: true };
}

export async function deleteScheduleNote(id: number): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, message: "로그인이 필요해요" };
  const supabase = await createClient();
  const { data: before } = await supabase.from("schedule_notes").select("photo_paths").eq("id", id).eq("author_id", viewer.id).maybeSingle();
  const { error } = await supabase.from("schedule_notes").delete().eq("id", id).eq("author_id", viewer.id);
  if (error) return { ok: false, message: "지우지 못했어요" };
  const mine = (before?.photo_paths ?? []).filter((p) => p.startsWith(`${viewer.id}/`));
  if (mine.length) await supabase.storage.from("brags").remove(mine);
  return { ok: true };
}
