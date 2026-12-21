// 굿즈 자랑글(회원이 올린 사진과 짧은 글) 읽기. 공개된 것만 공개 연결로 읽고 캐시한다.
// 표가 아직 없거나 읽기에 실패하면 빈 목록을 돌려준다(화면에서 자랑 칸이 사라질 뿐).
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { levelStepOf, type TagKind } from "@duckeep/shared";
import { CONTENT_TAG, createPublicClient } from "@/lib/supabase/public";
import { avatarUrl } from "./avatar";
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
  /** 글쓴이 프로필 사진(없으면 null) */
  authorAvatar: string | null;
  /** 글쓴이 깃털 단계(1~6) */
  authorLevel?: number;
  createdAt: string;
  tags: { name: string; kind: TagKind }[];
};
export type BragKind = "brag" | "pick";
/** 추천템 분류 */
export const PICK_CATEGORIES = [
  { id: "display", label: "진열" },
  { id: "storage", label: "수납" },
  { id: "deco", label: "꾸미기" },
  { id: "outing", label: "외출" },
] as const;
export type PickCategory = (typeof PICK_CATEGORIES)[number]["id"];

export type BragDetail = BragCard & {
  kind: BragKind;
  category: PickCategory | null;
  price: number | null;
  authorId: string;
  linkUrl: string | null;
  /** 굿즈 이름(번개장터·메루카링 찾아보기용) */
  nameKo: string | null;
  nameJa: string | null;
  /** 사진 속 굿즈(굿즈 자랑, 최대 5개). ja는 메루카리 검색 단어들 */
  items: GoodsItem[];
};

/** ja: 메루카리 검색 단어, jaKo: 단어마다 한국어 뜻(없으면 빈 문자열) */
export type GoodsItem = { ko: string; ja: string[]; jaKo: string[] };

function toItems(raw: unknown): GoodsItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((x) => {
    const ko = typeof x?.ko === "string" ? x.ko.trim() : "";
    const rawJa: unknown[] = Array.isArray(x?.ja) ? x.ja : [];
    const rawKo: unknown[] = Array.isArray(x?.jaKo) ? x.jaKo : [];
    const pairs = rawJa.flatMap((w, i) => (typeof w === "string" && w.trim() ? [{ ja: w.trim(), ko: typeof rawKo[i] === "string" ? (rawKo[i] as string) : "" }] : []));
    return ko ? [{ ko, ja: pairs.map((p) => p.ja), jaKo: pairs.map((p) => p.ko) }] : [];
  });
}

type Row = {
  id: number;
  author_id: string;
  body: string;
  photo_paths: string[];
  link_url: string | null;
  name_ko: string | null;
  name_ja: string | null;
  items: unknown;
  kind: string;
  category: string | null;
  price: number | null;
  created_at: string;
  brag_tags: { tags: { name: string; kind: TagKind } | null }[];
};

async function toCards(rows: Row[]): Promise<BragDetail[]> {
  const ids = [...new Set(rows.map((r) => r.author_id))];
  const { data: authors } = ids.length
    ? await createPublicClient().from("profiles").select("id, nickname, threads_handle, avatar_path").in("id", ids)
    : { data: [] };
  const byId = new Map((authors ?? []).map((a) => [a.id, a]));
  const { data: counts } = ids.length ? await createPublicClient().rpc("member_feather_counts", { p_users: ids }) : { data: [] };
  const steps = new Map((counts ?? []).map((c) => [c.user_id, levelStepOf(c.feathers, c.operator)]));
  return rows.map((r) => ({
    id: r.id,
    href: r.kind === "pick" ? `/recommend/${r.id}` : `/goods/${r.id}`,
    body: r.body,
    photoUrls: r.photo_paths.map(bragPhotoUrl),
    author: byId.get(r.author_id)?.nickname ?? null,
    authorThreads: byId.get(r.author_id)?.threads_handle ?? null,
    authorAvatar: avatarUrl(byId.get(r.author_id)?.avatar_path),
    authorLevel: steps.get(r.author_id),
    authorId: r.author_id,
    linkUrl: r.link_url,
    nameKo: r.name_ko,
    nameJa: r.name_ja,
    items: toItems(r.items),
    kind: r.kind === "pick" ? "pick" : "brag",
    category: (r.category as PickCategory | null) ?? null,
    price: r.price,
    createdAt: r.created_at,
    tags: r.brag_tags.flatMap((bt) => (bt.tags ? [bt.tags] : [])),
  }));
}

const COLUMNS = "id, author_id, body, photo_paths, link_url, name_ko, name_ja, items, kind, category, price, created_at, brag_tags(tags(name, kind))";

/** 최근 자랑글(kind="pick"이면 추천템). tag를 주면 그 태그가 달린 것만 */
export async function getBrags(limit = 60, tag?: string, kind: BragKind = "brag"): Promise<BragDetail[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(HOURS);

  let query = createPublicClient()
    .from("brags")
    // 태그로 거를 때는 그 태그가 달린 글만 남긴다(이때 글의 태그 목록에는 그 태그만 담긴다)
    .select(tag ? "id, author_id, body, photo_paths, link_url, name_ko, name_ja, kind, category, price, created_at, brag_tags!inner(tags!inner(name, kind))" : COLUMNS)
    .eq("kind", kind)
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
export async function getBragsWithLikes(limit = 90, kind: BragKind = "brag"): Promise<RankedBrag[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(HOURS);

  const recent = await getBrags(limit, undefined, kind);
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

/** 회원 추천템을 추천 격자 카드 모양으로(추천 화면·홈에서 운영자 글과 섞어 보여 준다) */
export type PickCard = {
  id: number;
  href: string;
  title: string;
  summary: string;
  label: string | null;
  seriesName: string;
  coverUrl: string | null;
  thumbUrl: string | null;
  publishedAt: string | null;
  priceText: string | null;
  category: PickCategory | null;
  author: string | null;
};

export const MEMBER_PICKS_NAME = "덕후 추천템";

export async function getPickCards(limit = 1000): Promise<PickCard[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(HOURS);
  const picks = await getBrags(limit, undefined, "pick");
  return picks.map((p) => ({
    id: p.id,
    href: p.href,
    title: p.nameKo ?? "추천템",
    summary: p.body,
    label: null,
    seriesName: MEMBER_PICKS_NAME,
    coverUrl: p.photoUrls[0] ?? null,
    thumbUrl: p.photoUrls[0] ?? null,
    publishedAt: p.createdAt,
    priceText: p.price != null ? `${p.price.toLocaleString("ko-KR")}원` : null,
    category: p.category,
    author: p.author,
  }));
}
