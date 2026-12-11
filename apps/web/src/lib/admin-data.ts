// 관리자 화면이 읽는 데이터. 운영자 로그인 연결로 읽어서 초안·숨김까지 보인다(RLS의 is_admin).
// 캐시하지 않는다. 고친 내용이 바로 보여야 한다.
import "server-only";
import { formatPostNumber, isCoupangPartnersUrl, isCoupangUrl, type Tables } from "@duckeep/shared";
import { createClient } from "@/lib/supabase/server";
import { mediaUrl } from "@/lib/supabase/public";
import { viewStatus, type ViewStatus } from "@/app/admin/posts/status";

export type SeriesRow = Tables<"series">;

export async function listSeries(): Promise<SeriesRow[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("series").select("*").order("sort_order").order("id");
  return data ?? [];
}

/** 시리즈마다 다음 회차 번호(지금까지 가장 큰 번호 + 1) */
export async function nextNumbers(): Promise<Record<number, number>> {
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select("series_id, number").not("number", "is", null);
  const result: Record<number, number> = {};
  for (const p of data ?? []) {
    result[p.series_id] = Math.max(result[p.series_id] ?? 0, p.number ?? 0);
  }
  for (const k of Object.keys(result)) result[Number(k)] += 1;
  return result;
}

export type AdminPostRow = {
  id: number;
  title: string;
  label: string;
  status: ViewStatus;
  publishedAt: string | null;
  coverUrl: string | null;
  updatedAt: string;
  itemCount: number;
};

export async function listPosts(): Promise<AdminPostRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("id, number, slug, title, status, published_at, cover_path, cover_thumb_path, updated_at, series!inner(name, number_format), items(count)")
    .order("created_at", { ascending: false });
  const now = Date.now();
  return (data ?? []).map((p) => ({
    id: p.id,
    title: p.title,
    label: formatPostNumber(p.series.number_format, p.number) ?? `${p.series.name} · ${p.slug ?? ""}`,
    status: viewStatus(p.status, p.published_at, now),
    publishedAt: p.published_at,
    coverUrl: mediaUrl(p.cover_thumb_path) ?? mediaUrl(p.cover_path),
    updatedAt: p.updated_at,
    itemCount: p.items[0]?.count ?? 0,
  }));
}

export type AdminPost = Tables<"posts"> & { tags: string[]; items: Tables<"items">[] };

export async function getPostForEdit(id: number): Promise<AdminPost | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("*, post_tags(tags(name)), items(*)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const { post_tags, items, ...post } = data;
  return {
    ...post,
    tags: post_tags.flatMap((pt) => (pt.tags ? [pt.tags.name] : [])),
    items: [...items].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
  };
}

/** "예전에 쓴 태그"로 보여 줄 이름. 다른 게시물에 달려 있는 태그만 준다.
 *  고치는 게시물(exceptPostId)에만 달린 태그는 빼서, 그 게시물에서 지운 태그가 다시 권해지지 않게 한다 */
export async function listTagNames(exceptPostId?: number): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("tags").select("name, post_tags(post_id)").order("name");
  return (data ?? []).filter((t) => t.post_tags.some((pt) => pt.post_id !== exceptPostId)).map((t) => t.name);
}

export async function getProfileForEdit() {
  const supabase = await createClient();
  const { data } = await supabase.from("site_profile").select("*").eq("id", 1).maybeSingle();
  return data;
}

export type PlaceRow = Tables<"places"> & { usedBy: number };

export async function listPlaces(): Promise<PlaceRow[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("places").select("*, items(count)").order("created_at", { ascending: false });
  return (data ?? []).map(({ items, ...p }) => ({ ...p, usedBy: items[0]?.count ?? 0 }));
}

export async function getPlace(id: number): Promise<Tables<"places"> | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("places").select("*").eq("id", id).maybeSingle();
  return data;
}

export async function listMapLists(): Promise<(Tables<"map_lists"> & { placeCount: number })[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("map_lists").select("*, places(count)").order("sort_order").order("id");
  return (data ?? []).map(({ places, ...l }) => ({ ...l, placeCount: places[0]?.count ?? 0 }));
}

export type Stats = {
  days: number;
  totals: { view: number; click: number; search: number };
  sources: { source: string; count: number }[];
  posts: { id: number; title: string; label: string; views: number; clicks: number }[];
  items: { id: number; title: string; postTitle: string; clicks: number }[];
  searches: { query: string; count: number; zero: boolean }[];
  recording: boolean;
};

/** 최근 며칠의 방문·클릭·검색 기록을 모아 센다. 운영자 한 명 규모라 코드에서 직접 센다 */
export async function getStats(days = 30): Promise<Stats> {
  const supabase = await createClient();
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const { data: events } = await supabase
    .from("events")
    .select("kind, post_id, item_id, query, result_count, source")
    .gte("created_at", since)
    .limit(50000);
  const list = events ?? [];

  const totals = { view: 0, click: 0, search: 0 };
  const sources = new Map<string, number>();
  const postViews = new Map<number, number>();
  const postClicks = new Map<number, number>();
  const itemClicks = new Map<number, number>();
  const searches = new Map<string, { count: number; zero: boolean }>();

  for (const e of list) {
    totals[e.kind] += 1;
    if (e.kind === "view") {
      sources.set(e.source, (sources.get(e.source) ?? 0) + 1);
      if (e.post_id) postViews.set(e.post_id, (postViews.get(e.post_id) ?? 0) + 1);
    } else if (e.kind === "click") {
      if (e.post_id) postClicks.set(e.post_id, (postClicks.get(e.post_id) ?? 0) + 1);
      if (e.item_id) itemClicks.set(e.item_id, (itemClicks.get(e.item_id) ?? 0) + 1);
    } else if (e.query) {
      const q = e.query.trim().toLowerCase();
      const prev = searches.get(q) ?? { count: 0, zero: false };
      searches.set(q, { count: prev.count + 1, zero: prev.zero || e.result_count === 0 });
    }
  }

  const postIds = [...new Set([...postViews.keys(), ...postClicks.keys()])];
  const itemIds = [...itemClicks.keys()];
  const [postsRes, itemsRes] = await Promise.all([
    postIds.length
      ? supabase.from("posts").select("id, number, slug, title, series(name, number_format)").in("id", postIds)
      : Promise.resolve({ data: [] }),
    itemIds.length ? supabase.from("items").select("id, title, posts(title)").in("id", itemIds) : Promise.resolve({ data: [] }),
  ]);

  const posts = (postsRes.data ?? [])
    .map((p) => ({
      id: p.id,
      title: p.title,
      label: (p.series && formatPostNumber(p.series.number_format, p.number)) ?? p.series?.name ?? "",
      views: postViews.get(p.id) ?? 0,
      clicks: postClicks.get(p.id) ?? 0,
    }))
    .sort((a, b) => b.views - a.views || b.clicks - a.clicks)
    .slice(0, 20);

  const items = (itemsRes.data ?? [])
    .map((i) => ({ id: i.id, title: i.title, postTitle: i.posts?.title ?? "", clicks: itemClicks.get(i.id) ?? 0 }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 20);

  return {
    days,
    totals,
    sources: [...sources.entries()].map(([source, count]) => ({ source, count })).sort((a, b) => b.count - a.count),
    posts,
    items,
    searches: [...searches.entries()]
      .map(([query, v]) => ({ query, ...v }))
      .sort((a, b) => Number(b.zero) - Number(a.zero) || b.count - a.count)
      .slice(0, 30),
    recording: !!process.env.SUPABASE_SECRET_KEY,
  };
}

export async function listInquiries(): Promise<Tables<"inquiries">[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("inquiries").select("*").order("created_at", { ascending: false }).limit(200);
  return data ?? [];
}

export async function countNewInquiries(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase.from("inquiries").select("id", { count: "exact", head: true }).eq("status", "new");
  return count ?? 0;
}

export type AdminTodo = {
  /** 가격 확인한 지 30일 지난 판매 중 상품(공개 게시물) */
  stalePrices: { itemId: number; postId: number; title: string; checkedOn: string }[];
  staleCount: number;
  /** 지난 링크 점검에서 끊긴 링크 */
  brokenCount: number;
  /** 지난 30일 동안 찾았는데 결과가 없던 검색어(많이 찾은 순) */
  zeroSearches: { query: string; count: number }[];
  /** 파트너스 링크가 아닌 일반 쿠팡 주소(눌러도 수수료가 생기지 않는다) */
  plainCoupang: { itemId: number; postId: number; title: string }[];
};

/** 관리 홈의 "할 일" */
export async function getTodo(): Promise<AdminTodo> {
  const supabase = await createClient();
  const seoulToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const cutoff = new Date(Date.parse(`${seoulToday}T00:00:00Z`) - 30 * 86400_000).toISOString().slice(0, 10);
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();

  const [stale, broken, searches, coupang] = await Promise.all([
    supabase
      .from("items")
      .select("id, post_id, title, price_checked_on, posts!inner(status)", { count: "exact" })
      .eq("kind", "product")
      .eq("status", "active")
      .not("price", "is", null)
      .lt("price_checked_on", cutoff)
      .eq("posts.status", "published")
      .order("price_checked_on")
      .limit(5),
    supabase.from("items").select("id", { count: "exact", head: true }).eq("link_status", "broken"),
    supabase.from("events").select("query").eq("kind", "search").eq("result_count", 0).gte("created_at", since).limit(2000),
    supabase.from("items").select("id, post_id, title, url").or("url.ilike.%coupang.com%,url.ilike.%coupa.ng%").limit(500),
  ]);

  const counts = new Map<string, number>();
  for (const e of searches.data ?? []) {
    const q = e.query?.trim();
    if (q) counts.set(q, (counts.get(q) ?? 0) + 1);
  }

  return {
    stalePrices: (stale.data ?? []).map((i) => ({ itemId: i.id, postId: i.post_id, title: i.title, checkedOn: i.price_checked_on ?? "" })),
    staleCount: stale.count ?? 0,
    brokenCount: broken.count ?? 0,
    zeroSearches: [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([query, count]) => ({ query, count })),
    plainCoupang: (coupang.data ?? [])
      .filter((i) => isCoupangUrl(i.url) && !isCoupangPartnersUrl(i.url))
      .map((i) => ({ itemId: i.id, postId: i.post_id, title: i.title })),
  };
}

/** 게시물 상태별 개수(공개·예약·초안·숨김) */
export async function countPostsByStatus(): Promise<Record<ViewStatus, number>> {
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select("status, published_at");
  const now = Date.now();
  const counts: Record<ViewStatus, number> = { published: 0, scheduled: 0, draft: 0, hidden: 0 };
  for (const p of data ?? []) counts[viewStatus(p.status, p.published_at, now)]++;
  return counts;
}
