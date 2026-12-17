// 굿즈 자랑글(회원이 올린 사진과 짧은 글) 읽기. 공개된 것만 공개 연결로 읽고 캐시한다.
// 표가 아직 없거나 읽기에 실패하면 빈 목록을 돌려준다(화면에서 자랑 칸이 사라질 뿐).
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { TagKind } from "@duckeep/shared";
import { CONTENT_TAG, createPublicClient } from "@/lib/supabase/public";
import { byHot, type RankedBrag } from "./brag-rank";

const HOURS = { stale: 300, revalidate: 3600, expire: 86400 };

export function bragPhotoUrl(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/brags/${path}`;
}

export type BragCard = {
  id: number;
  href: string;
  body: string;
  photoUrls: string[];
  author: string | null;
  /** 운영자가 확인한 스레드 아이디 */
  authorThreads: string | null;
  createdAt: string;
  tags: { name: string; kind: TagKind }[];
};
export type BragDetail = BragCard & {
  authorId: string;
  linkUrl: string | null;
  /** 굿즈 이름(번개장터·메루카링 찾아보기용) */
  nameKo: string | null;
  nameJa: string | null;
};

type Row = {
  id: number;
  author_id: string;
  body: string;
  photo_paths: string[];
  link_url: string | null;
  name_ko: string | null;
  name_ja: string | null;
  created_at: string;
  brag_tags: { tags: { name: string; kind: TagKind } | null }[];
};

async function toCards(rows: Row[]): Promise<BragDetail[]> {
  const ids = [...new Set(rows.map((r) => r.author_id))];
  const { data: authors } = ids.length
    ? await createPublicClient().from("profiles").select("id, nickname, threads_handle").in("id", ids)
    : { data: [] };
  const byId = new Map((authors ?? []).map((a) => [a.id, a]));
  return rows.map((r) => ({
    id: r.id,
    href: `/brag/${r.id}`,
    body: r.body,
    photoUrls: r.photo_paths.map(bragPhotoUrl),
    author: byId.get(r.author_id)?.nickname ?? null,
    authorThreads: byId.get(r.author_id)?.threads_handle ?? null,
    authorId: r.author_id,
    linkUrl: r.link_url,
    nameKo: r.name_ko,
    nameJa: r.name_ja,
    createdAt: r.created_at,
    tags: r.brag_tags.flatMap((bt) => (bt.tags ? [bt.tags] : [])),
  }));
}

const COLUMNS = "id, author_id, body, photo_paths, link_url, name_ko, name_ja, created_at, brag_tags(tags(name, kind))";

/** 최근 자랑글. tag를 주면 그 태그가 달린 것만 */
export async function getBrags(limit = 60, tag?: string): Promise<BragDetail[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(HOURS);

  let query = createPublicClient()
    .from("brags")
    // 태그로 거를 때는 그 태그가 달린 글만 남긴다(이때 글의 태그 목록에는 그 태그만 담긴다)
    .select(tag ? "id, author_id, body, photo_paths, link_url, name_ko, name_ja, created_at, brag_tags!inner(tags!inner(name, kind))" : COLUMNS)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (tag) query = query.eq("brag_tags.tags.name", tag);
  const { data, error } = await query;
  if (error || !data) return [];
  return toCards(data as unknown as Row[]);
}

/** 자랑글 하나. 없거나 가려졌으면 null */
export async function getBrag(id: number): Promise<BragDetail | null> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(HOURS);

  if (!Number.isInteger(id) || id <= 0) return null;
  const { data, error } = await createPublicClient().from("brags").select(COLUMNS).eq("id", id).maybeSingle();
  if (error || !data) return null;
  return (await toCards([data as unknown as Row]))[0] ?? null;
}

export type { RankedBrag } from "./brag-rank";

/** 자랑 목록에 좋아요 수를 붙인다(최신순 그대로) */
export async function getBragsWithLikes(limit = 90): Promise<RankedBrag[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(HOURS);

  const recent = await getBrags(limit);
  if (!recent.length) return [];
  const { data } = await createPublicClient().rpc("like_counts", { p_kind: "brag", p_ids: recent.map((b) => b.id) });
  const likes = new Map((data ?? []).map((r) => [r.target_id, Number(r.likes)]));
  return recent.map((b) => ({ ...b, likes: likes.get(b.id) ?? 0 }));
}

/** 지금 뜨는 자랑: 최근 30개 중 "좋아요 ÷ 지난 시간" 점수 순(lib/brag-rank.ts byHot).
 *  지금 시각이 들어가는 계산이라 캐시 안에서 한다(한 시간마다 다시 계산) */
export async function getPopularBrags(limit = 3): Promise<RankedBrag[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(HOURS);
  return [...(await getBragsWithLikes(30))].sort(byHot(Date.now())).slice(0, limit);
}
