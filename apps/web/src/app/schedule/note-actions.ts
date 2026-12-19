"use server";

// 일정의 실시간 소식·다녀온 후기. 읽기는 누구나(가려지지 않은 것), 남기기·지우기는 로그인한 회원.
// 횟수·사진 경로·공개된 일정인지는 DB가 한 번 더 막는다(실시간 소식은 같은 일정에 10분에 한 번, 하루 30개).
import { levelStepOf } from "@duckeep/shared";
import { avatarUrl } from "@/lib/avatar";
import { bragPhotoUrl } from "@/lib/brag";
import { getViewer } from "@/lib/member";
import { NOTE_STATES, PAGE_SIZE, REVIEW_PHOTOS, seoulDay, type NoteState, type ScheduleNote } from "@/lib/schedule-notes";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; message: string };
type Row = { id: number; kind: string; state: string | null; body: string; photo_paths: string[]; created_at: string; author_id: string };
const COLS = "id, kind, state, body, photo_paths, created_at, author_id";

async function toNotes(rows: Row[]): Promise<ScheduleNote[]> {
  if (!rows.length) return [];
  const supabase = await createClient();
  const viewer = await getViewer();
  const ids = [...new Set(rows.map((r) => r.author_id))];
  const { data: authors } = await supabase.from("profiles").select("id, nickname, threads_handle, avatar_path").in("id", ids);
  const byId = new Map((authors ?? []).map((a) => [a.id, a]));
  // 글쓴이 깃털 단계(운영자는 운영자 오리)
  const { data: counts } = await supabase.rpc("member_feather_counts", { p_users: ids });
  const steps = new Map((counts ?? []).map((c) => [c.user_id, levelStepOf(c.feathers, c.operator)]));
  return rows.map((r) => {
    const a = byId.get(r.author_id);
    return {
      id: r.id,
      kind: r.kind as ScheduleNote["kind"],
      state: (r.state as NoteState | null) ?? null,
      body: r.body,
      photoUrls: r.photo_paths.map(bragPhotoUrl),
      createdAt: r.created_at,
      author: {
        id: a ? r.author_id : null,
        nickname: a?.nickname ?? "탈퇴한 회원",
        threads: a?.threads_handle ?? null,
        avatarUrl: avatarUrl(a?.avatar_path),
        levelStep: a ? steps.get(r.author_id) : undefined,
      },
      mine: viewer?.id === r.author_id,
    };
  });
}

const todayStart = () => new Date(`${seoulDay(Date.now())}T00:00:00+09:00`).toISOString();

/** 일정 화면용: 오늘 실시간 소식(최대 100개, 요약과 미리보기용), 지난 소식 수, 최근 후기 10개와 전체 후기 수 */
export async function loadScheduleNotes(scheduleId: number): Promise<{
  live: ScheduleNote[];
  liveEarlier: number;
  reviews: ScheduleNote[];
  reviewTotal: number;
}> {
  const supabase = await createClient();
  const since = todayStart();
  const base = () => supabase.from("schedule_notes").select(COLS, { count: "exact" }).eq("schedule_id", scheduleId).is("moderated_at", null);
  const [live, earlier, reviews] = await Promise.all([
    base().eq("kind", "live").gte("created_at", since).order("created_at", { ascending: false }).limit(100),
    supabase.from("schedule_notes").select("id", { count: "exact", head: true }).eq("schedule_id", scheduleId).eq("kind", "live").lt("created_at", since).is("moderated_at", null),
    base().eq("kind", "review").order("created_at", { ascending: false }).limit(10),
  ]);
  return {
    live: await toNotes((live.data ?? []) as Row[]),
    liveEarlier: earlier.count ?? 0,
    reviews: await toNotes((reviews.data ?? []) as Row[]),
    reviewTotal: reviews.count ?? 0,
  };
}

/** 전체 보기: 최신순으로 20개씩. before는 지금까지 본 마지막 글의 시각 */
export async function loadNotesPage(
  scheduleId: number,
  kind: "live" | "review",
  opts: { before?: string; state?: NoteState | null; photosOnly?: boolean } = {},
): Promise<{ items: ScheduleNote[]; hasMore: boolean; total: number }> {
  const supabase = await createClient();
  let q = supabase.from("schedule_notes").select(COLS, { count: "exact" }).eq("schedule_id", scheduleId).eq("kind", kind).is("moderated_at", null);
  if (opts.state && opts.state in NOTE_STATES) q = q.eq("state", opts.state);
  if (opts.photosOnly) q = q.not("photo_paths", "eq", "{}");
  if (opts.before) q = q.lt("created_at", opts.before);
  const { data, count } = await q.order("created_at", { ascending: false }).limit(PAGE_SIZE + 1);
  const rows = (data ?? []) as Row[];
  return { items: await toNotes(rows.slice(0, PAGE_SIZE)), hasMore: rows.length > PAGE_SIZE, total: count ?? 0 };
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
  const { error } = await supabase.from("schedule_notes").insert({ schedule_id: input.scheduleId, kind: input.kind, state, body, photo_paths: photos });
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
