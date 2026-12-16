// 화면에서 쓰는 읽기. 웹 apps/web/src/lib/content.ts·brag.ts와 같은 열을 읽는다.
import { scheduleKindGroup, type ScheduleKind } from "@duckeep/shared";
import { publicUrl, supabase } from "./supabase";
import { addDays } from "./date";

export type ScheduleItem = {
  id: number;
  kind: ScheduleKind;
  title: string;
  startsOn: string;
  endsOn: string | null;
  place: string | null;
  tags: string[];
  thumbUrl: string | null;
};

type ScheduleRow = {
  id: number;
  kind: ScheduleKind;
  title: string;
  starts_on: string;
  ends_on: string | null;
  place_text: string | null;
  places: { name: string } | null;
  schedule_tags: { tags: { name: string } | null }[];
  posts: { cover_path: string | null; cover_thumb_path: string | null } | null;
};

/** today부터 days일 안에 열려 있는 일정(이미 진행 중인 것 포함). 시작일 순 */
export async function getSchedulesBetween(from: string, to: string): Promise<ScheduleItem[]> {
  const { data, error } = await supabase
    .from("schedules")
    .select("id, kind, title, starts_on, ends_on, place_text, places(name), schedule_tags(tags(name)), posts(cover_path, cover_thumb_path)")
    .lte("starts_on", to)
    .or(`ends_on.gte.${from},and(ends_on.is.null,starts_on.gte.${from})`)
    .order("starts_on")
    .limit(200);
  if (error) throw error;
  return ((data ?? []) as unknown as ScheduleRow[]).map((r) => ({
    id: r.id,
    kind: r.kind,
    title: r.title,
    startsOn: r.starts_on,
    endsOn: r.ends_on,
    place: r.places?.name ?? r.place_text,
    tags: r.schedule_tags.flatMap((st) => (st.tags ? [st.tags.name] : [])),
    thumbUrl: publicUrl("media", r.posts?.cover_thumb_path) ?? publicUrl("media", r.posts?.cover_path),
  }));
}

export function getWeekSchedules(monday: string) {
  return getSchedulesBetween(monday, addDays(monday, 6));
}

export { scheduleKindGroup };

export type BragItem = {
  id: number;
  body: string;
  photoUrls: string[];
  linkUrl: string | null;
  createdAt: string;
  author: { id: string; nickname: string | null; threads: string | null };
  tags: string[];
};

type BragRow = {
  id: number;
  author_id: string;
  body: string;
  photo_paths: string[];
  link_url: string | null;
  created_at: string;
  brag_tags: { tags: { name: string } | null }[];
};

async function withAuthors(rows: BragRow[]): Promise<BragItem[]> {
  const ids = [...new Set(rows.map((r) => r.author_id))];
  const { data: authors } = ids.length
    ? await supabase.from("profiles").select("id, nickname, threads_handle").in("id", ids)
    : { data: [] };
  const byId = new Map((authors ?? []).map((a) => [a.id, a]));
  return rows.map((r) => ({
    id: r.id,
    body: r.body,
    photoUrls: r.photo_paths.map((p) => publicUrl("brags", p)!),
    linkUrl: r.link_url,
    createdAt: r.created_at,
    author: { id: r.author_id, nickname: byId.get(r.author_id)?.nickname ?? null, threads: byId.get(r.author_id)?.threads_handle ?? null },
    tags: r.brag_tags.flatMap((bt) => (bt.tags ? [bt.tags.name] : [])),
  }));
}

const BRAG_COLUMNS = "id, author_id, body, photo_paths, link_url, created_at, brag_tags(tags(name))";

export async function getBrags(limit = 30): Promise<BragItem[]> {
  const { data, error } = await supabase.from("brags").select(BRAG_COLUMNS).order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return withAuthors((data ?? []) as unknown as BragRow[]);
}

export async function getBrag(id: number): Promise<BragItem | null> {
  const { data } = await supabase.from("brags").select(BRAG_COLUMNS).eq("id", id).maybeSingle();
  if (!data) return null;
  const [one] = await withAuthors([data as unknown as BragRow]);
  return one;
}

/** 좋아요 수. DB 함수 like_counts(웹과 같은 것) */
export async function getLikeCounts(kind: "brag" | "schedule", ids: number[]): Promise<Map<number, number>> {
  if (!ids.length) return new Map();
  const { data } = await supabase.rpc("like_counts", { p_kind: kind, p_ids: ids });
  return new Map((data ?? []).map((r) => [r.target_id, Number(r.likes)]));
}

export type PickItem = { id: number; number: number | null; title: string; summary: string; coverUrl: string | null };

/** 덕킵이 고른 덕질템(시리즈 pick) 최신 글 */
export async function getLatestPicks(limit = 3): Promise<PickItem[]> {
  const { data, error } = await supabase
    .from("posts")
    .select("id, number, title, summary, cover_path, series!inner(slug)")
    .eq("series.slug", "pick")
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((p) => ({ id: p.id, number: p.number, title: p.title, summary: p.summary, coverUrl: publicUrl("media", p.cover_path) }));
}
