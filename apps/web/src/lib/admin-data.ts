// 관리자 화면이 읽는 데이터. 운영자 로그인 연결로 읽어서 초안·숨김까지 보인다(RLS의 is_admin).
// 캐시하지 않는다. 고친 내용이 바로 보여야 한다.
import "server-only";
import { type Tables } from "@duckeep/shared";
import { isRecording } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { createOperatorClient } from "@/lib/supabase/server";
import { mediaUrl } from "@/lib/supabase/public";
import { viewStatus, type ViewStatus } from "@/app/admin/posts/status";

export type SeriesRow = Tables<"series">;

export async function listSeries(): Promise<SeriesRow[]> {
  const supabase = await createOperatorClient();
  const { data } = await supabase.from("series").select("*").order("sort_order").order("id");
  return data ?? [];
}

/** 시리즈마다 다음 회차 번호(지금까지 가장 큰 번호 + 1) */
export async function nextNumbers(): Promise<Record<number, number>> {
  const supabase = await createOperatorClient();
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
  const supabase = await createOperatorClient();
  const { data } = await supabase
    .from("posts")
    .select("id, number, slug, title, status, published_at, cover_path, cover_thumb_path, updated_at, series!inner(name, number_format), items(count)")
    .order("created_at", { ascending: false });
  const now = Date.now();
  return (data ?? []).map((p) => ({
    id: p.id,
    title: p.title,
    label: p.series.name,
    status: viewStatus(p.status, p.published_at, now),
    publishedAt: p.published_at,
    coverUrl: mediaUrl(p.cover_thumb_path) ?? mediaUrl(p.cover_path),
    updatedAt: p.updated_at,
    itemCount: p.items[0]?.count ?? 0,
  }));
}

export type AdminPost = Tables<"posts"> & { tags: string[]; items: Tables<"items">[] };

export async function getPostForEdit(id: number): Promise<AdminPost | null> {
  const supabase = await createOperatorClient();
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
  const supabase = await createOperatorClient();
  const { data } = await supabase.from("tags").select("name, post_tags(post_id)").order("name");
  return (data ?? []).filter((t) => t.post_tags.some((pt) => pt.post_id !== exceptPostId)).map((t) => t.name);
}

export async function getProfileForEdit() {
  const supabase = await createOperatorClient();
  const { data } = await supabase.from("site_profile").select("*").eq("id", 1).maybeSingle();
  return data;
}

/**
 * 운영자 본인의 회원 계정들(profiles.is_operator). 이 계정이 올린 일정·장소는 관리 화면에서 "회원"으로 따로 표시하지 않는다.
 * 회원은 이 열을 읽을 수 없어서 관리 키로 읽는다.
 */
export async function operatorIds(): Promise<Set<string>> {
  const { data } = await createAdminClient().from("profiles").select("id").eq("is_operator", true);
  return new Set((data ?? []).map((p) => p.id));
}

/** usedBy: 이 장소를 쓰는 게시물 항목 수, schedulesBy: 이 장소의 일정 수. byMember: 회원(운영자 계정 빼고)이 일정을 올리며 더한 장소 */
export type PlaceRow = Tables<"places"> & { usedBy: number; schedulesBy: number; byMember: boolean };

export async function listPlaces(): Promise<PlaceRow[]> {
  const supabase = await createOperatorClient();
  const [{ data }, operators] = await Promise.all([
    supabase.from("places").select("*, items(count), schedules(count)").order("created_at", { ascending: false }),
    operatorIds(),
  ]);
  return (data ?? []).map(({ items, schedules, ...p }) => ({
    ...p,
    usedBy: items[0]?.count ?? 0,
    schedulesBy: schedules[0]?.count ?? 0,
    byMember: !!p.created_by && !operators.has(p.created_by),
  }));
}

export async function getPlace(id: number): Promise<Tables<"places"> | null> {
  const supabase = await createOperatorClient();
  const { data } = await supabase.from("places").select("*").eq("id", id).maybeSingle();
  return data;
}

export async function listMapLists(): Promise<(Tables<"map_lists"> & { placeCount: number })[]> {
  const supabase = await createOperatorClient();
  const { data } = await supabase.from("map_lists").select("*, places(count)").order("sort_order").order("id");
  return (data ?? []).map(({ places, ...l }) => ({ ...l, placeCount: places[0]?.count ?? 0 }));
}

/** byMember: 회원(운영자 계정 빼고)이 올린 일정 */
export type AdminSchedule = Tables<"schedules"> & { tags: string[]; placeName: string | null; authorName: string | null; byMember: boolean };

/** 관리 화면의 일정 목록(시작일이 늦은 것부터) */
export async function listSchedules(): Promise<AdminSchedule[]> {
  const supabase = await createOperatorClient();
  const [{ data }, operators] = await Promise.all([
    supabase.from("schedules").select("*, places(name), schedule_tags(tags(name))").order("starts_on", { ascending: false }).limit(500),
    operatorIds(),
  ]);
  return (data ?? []).map(({ places, schedule_tags, ...s }) => ({
    ...s,
    placeName: places?.name ?? null,
    tags: schedule_tags.flatMap((st) => (st.tags ? [st.tags.name] : [])),
    authorName: null,
    byMember: !!s.author_id && !operators.has(s.author_id),
  }));
}

export async function getScheduleForEdit(id: number): Promise<AdminSchedule | null> {
  const supabase = await createOperatorClient();
  const { data } = await supabase.from("schedules").select("*, places(name), schedule_tags(tags(name))").eq("id", id).maybeSingle();
  if (!data) return null;
  const { places, schedule_tags, ...s } = data;
  const operators = s.author_id ? await operatorIds() : new Set<string>();
  return {
    ...s,
    placeName: places?.name ?? null,
    tags: schedule_tags.flatMap((st) => (st.tags ? [st.tags.name] : [])),
    authorName: null,
    byMember: !!s.author_id && !operators.has(s.author_id),
  };
}

/** 일정 폼에서 고를 것들: 장소, 게시물, 최애·판매처 태그 이름 */
export async function getScheduleFormOptions() {
  const supabase = await createOperatorClient();
  const [places, posts, tags] = await Promise.all([
    supabase.from("places").select("id, name, country").order("name"),
    supabase.from("posts").select("id, title").order("created_at", { ascending: false }).limit(300),
    supabase.from("tags").select("name").in("kind", ["work", "character", "brand"]).order("name"),
  ]);
  return {
    places: places.data ?? [],
    posts: posts.data ?? [],
    tagNames: (tags.data ?? []).map((t) => t.name),
  };
}

/** byMember: 회원(운영자 계정 빼고)이 일정·자랑을 올리며 바로 더한 작품 */
export type AdminTag = Tables<"tags"> & { postCount: number; byMember: boolean };

/** 관리 화면의 태그 목록(이름순)과 각 태그가 붙은 게시물 수 */
export async function listTags(): Promise<AdminTag[]> {
  const supabase = await createOperatorClient();
  const [{ data }, operators] = await Promise.all([supabase.from("tags").select("*, post_tags(count)").order("name"), operatorIds()]);
  return (data ?? []).map(({ post_tags, ...t }) => ({ ...t, postCount: post_tags[0]?.count ?? 0, byMember: !!t.created_by && !operators.has(t.created_by) }));
}

export type Stats = {
  days: number;
  totals: { visit: number; view: number; click: number; route: number; search: number; save: number; favorite: number; calendar: number; market: number };
  /** 유입 경로. 방문 기록이 생기기 전 기간이면 게시물 조회 기준으로 센다(basis) */
  sources: { source: string; count: number }[];
  sourceBasis: "visit" | "view";
  /** 처음 본 화면 */
  landings: { page: string; count: number }[];
  /** 날짜별(서울 기준) 방문·조회. 오래된 날부터 */
  daily: { date: string; visits: number; views: number }[];
  posts: { id: number; title: string; label: string; views: number; clicks: number }[];
  items: { id: number; title: string; postTitle: string; clicks: number }[];
  places: { id: number; name: string; routes: number }[];
  /** 일정별 조회·저장·캘린더에 추가 */
  schedules: { id: number; title: string; views: number; saves: number; calendars: number }[];
  /** 최애별 즐겨찾기 */
  favorites: { name: string; count: number }[];
  searches: { query: string; count: number; zero: boolean }[];
  /** 굿즈 자랑 찾아보기에서 누른 곳별 횟수와, 메루카링으로 많이 찾은 단어 */
  markets: { market: string; count: number; brags: number }[];
  marketQueries: { query: string; count: number }[];
  /** 지금 이 서버가 기록을 남기는지(운영 배포에서만 남긴다) */
  recording: boolean;
};

const seoulDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" });

const bump = <K,>(map: Map<K, number>, key: K) => map.set(key, (map.get(key) ?? 0) + 1);
const ranked = <K,>(map: Map<K, number>) => [...map.entries()].sort((a, b) => b[1] - a[1]);

/** 최근 며칠의 방문·조회·클릭·길찾기·검색 기록을 모아 센다. 운영자 한 명 규모라 코드에서 직접 센다 */
export async function getStats(days = 30): Promise<Stats> {
  const supabase = await createOperatorClient();
  const now = Date.now();
  const since = new Date(now - days * 86400000).toISOString();
  const { data: events } = await supabase
    .from("events")
    .select("kind, post_id, item_id, place_id, schedule_id, tag_id, brag_id, market, page, query, result_count, source, created_at")
    .gte("created_at", since)
    .order("created_at")
    .limit(50000);
  const list = events ?? [];

  const totals = { visit: 0, view: 0, click: 0, route: 0, search: 0, save: 0, favorite: 0, calendar: 0, market: 0 };
  const visitSources = new Map<string, number>();
  const viewSources = new Map<string, number>();
  const landings = new Map<string, number>();
  const dailyVisits = new Map<string, number>();
  const dailyViews = new Map<string, number>();
  const postViews = new Map<number, number>();
  const postClicks = new Map<number, number>();
  const itemClicks = new Map<number, number>();
  const placeRoutes = new Map<number, number>();
  const scheduleViews = new Map<number, number>();
  const scheduleSaves = new Map<number, number>();
  const scheduleCalendars = new Map<number, number>();
  const favoriteCounts = new Map<string, number>();
  const searches = new Map<string, { count: number; zero: boolean }>();
  const marketCounts = new Map<string, number>();
  const marketBrags = new Map<string, Set<number>>();
  const marketQueries = new Map<string, number>();

  for (const e of list) {
    totals[e.kind] += 1;
    const day = seoulDay.format(new Date(e.created_at));
    if (e.kind === "visit") {
      bump(visitSources, e.source);
      bump(landings, e.page ?? "other");
      bump(dailyVisits, day);
    } else if (e.kind === "view" && e.schedule_id) {
      bump(scheduleViews, e.schedule_id);
    } else if (e.kind === "view") {
      bump(viewSources, e.source);
      bump(dailyViews, day);
      if (e.post_id) bump(postViews, e.post_id);
    } else if (e.kind === "save") {
      if (e.schedule_id) bump(scheduleSaves, e.schedule_id);
    } else if (e.kind === "calendar") {
      if (e.schedule_id) bump(scheduleCalendars, e.schedule_id);
    } else if (e.kind === "favorite") {
      if (e.query) bump(favoriteCounts, e.query);
    } else if (e.kind === "click") {
      if (e.post_id) bump(postClicks, e.post_id);
      if (e.item_id) bump(itemClicks, e.item_id);
    } else if (e.kind === "route") {
      if (e.place_id) bump(placeRoutes, e.place_id);
    } else if (e.kind === "market") {
      if (e.market) {
        bump(marketCounts, e.market);
        if (e.brag_id) marketBrags.set(e.market, (marketBrags.get(e.market) ?? new Set()).add(e.brag_id));
        if (e.market === "mercaring" && e.query) bump(marketQueries, e.query);
      }
    } else if (e.query) {
      const q = e.query.trim().toLowerCase();
      const prev = searches.get(q) ?? { count: 0, zero: false };
      searches.set(q, { count: prev.count + 1, zero: prev.zero || e.result_count === 0 });
    }
  }

  const daily: Stats["daily"] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = seoulDay.format(new Date(now - i * 86400000));
    daily.push({ date, visits: dailyVisits.get(date) ?? 0, views: dailyViews.get(date) ?? 0 });
  }

  const postIds = [...new Set([...postViews.keys(), ...postClicks.keys()])];
  const itemIds = [...itemClicks.keys()];
  const placeIds = [...placeRoutes.keys()];
  const scheduleIds = [...new Set([...scheduleViews.keys(), ...scheduleSaves.keys(), ...scheduleCalendars.keys()])];
  const [postsRes, itemsRes, placesRes, schedulesRes] = await Promise.all([
    postIds.length ? supabase.from("posts").select("id, title, series(name)").in("id", postIds) : Promise.resolve({ data: [] }),
    itemIds.length ? supabase.from("items").select("id, title, posts(title)").in("id", itemIds) : Promise.resolve({ data: [] }),
    placeIds.length ? supabase.from("places").select("id, name").in("id", placeIds) : Promise.resolve({ data: [] }),
    scheduleIds.length ? supabase.from("schedules").select("id, title").in("id", scheduleIds) : Promise.resolve({ data: [] }),
  ]);

  const posts = (postsRes.data ?? [])
    .map((p) => ({
      id: p.id,
      title: p.title,
      label: p.series?.name ?? "",
      views: postViews.get(p.id) ?? 0,
      clicks: postClicks.get(p.id) ?? 0,
    }))
    .sort((a, b) => b.views - a.views || b.clicks - a.clicks)
    .slice(0, 20);

  const items = (itemsRes.data ?? [])
    .map((i) => ({ id: i.id, title: i.title, postTitle: i.posts?.title ?? "", clicks: itemClicks.get(i.id) ?? 0 }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 20);

  const places = (placesRes.data ?? [])
    .map((p) => ({ id: p.id, name: p.name, routes: placeRoutes.get(p.id) ?? 0 }))
    .sort((a, b) => b.routes - a.routes)
    .slice(0, 20);

  const schedules = (schedulesRes.data ?? [])
    .map((sc) => ({
      id: sc.id,
      title: sc.title,
      views: scheduleViews.get(sc.id) ?? 0,
      saves: scheduleSaves.get(sc.id) ?? 0,
      calendars: scheduleCalendars.get(sc.id) ?? 0,
    }))
    .sort((a, b) => b.views - a.views || b.saves + b.calendars - (a.saves + a.calendars))
    .slice(0, 20);

  const sourceBasis = totals.visit > 0 ? "visit" : "view";
  return {
    days,
    totals,
    sources: ranked(sourceBasis === "visit" ? visitSources : viewSources).map(([source, count]) => ({ source, count })),
    sourceBasis,
    landings: ranked(landings).map(([page, count]) => ({ page, count })),
    daily,
    posts,
    items,
    places,
    schedules,
    favorites: ranked(favoriteCounts).map(([name, count]) => ({ name, count })),
    markets: ranked(marketCounts).map(([market, count]) => ({ market, count, brags: marketBrags.get(market)?.size ?? 0 })),
    marketQueries: ranked(marketQueries)
      .slice(0, 10)
      .map(([query, count]) => ({ query, count })),
    searches: [...searches.entries()]
      .map(([query, v]) => ({ query, ...v }))
      .sort((a, b) => Number(b.zero) - Number(a.zero) || b.count - a.count)
      .slice(0, 30),
    recording: isRecording(),
  };
}

export async function listInquiries(): Promise<Tables<"inquiries">[]> {
  const supabase = await createOperatorClient();
  const { data } = await supabase.from("inquiries").select("*").order("created_at", { ascending: false }).limit(200);
  return data ?? [];
}

export async function countNewInquiries(): Promise<number> {
  const supabase = await createOperatorClient();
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
  /** 장소가 목록에 없어서 글·지도 링크로만 받은 일정(장소로 등록하면 지도에 뜬다) */
  needsPlace: { id: number; title: string }[];
  /** 회원이 요청한 작품 이름(아직 처리 안 한 것), 이름별 요청 수 */
  workRequests: { name: string; count: number; firstAt: string }[];
};

/** 관리 홈의 "할 일" */
export async function getTodo(): Promise<AdminTodo> {
  const supabase = await createOperatorClient();
  const seoulToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const cutoff = new Date(Date.parse(`${seoulToday}T00:00:00Z`) - 30 * 86400_000).toISOString().slice(0, 10);
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();

  const [stale, broken, searches, unplaced, requests] = await Promise.all([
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
    supabase
      .from("schedules")
      .select("id, title")
      .is("place_id", null)
      .or("place_text.not.is.null,place_url.not.is.null")
      .or(`ends_on.gte.${seoulToday},and(ends_on.is.null,starts_on.gte.${seoulToday})`)
      .order("starts_on")
      .limit(50),
    supabase.from("work_requests").select("name, created_at").is("resolved_at", null).order("created_at").limit(500),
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
    needsPlace: (unplaced.data ?? []).map((sc) => ({ id: sc.id, title: sc.title })),
    workRequests: groupRequests(requests.data ?? []),
  };
}

/** 같은 이름(띄어쓰기·대소문자만 다른 것 포함)끼리 묶는다. 요청 많은 순 */
function groupRequests(rows: { name: string; created_at: string }[]): AdminTodo["workRequests"] {
  const map = new Map<string, { name: string; count: number; firstAt: string }>();
  for (const r of rows) {
    const key = r.name.trim().toLowerCase().replace(/\s+/g, "");
    const cur = map.get(key);
    if (cur) cur.count++;
    else map.set(key, { name: r.name.trim(), count: 1, firstAt: r.created_at });
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.firstAt.localeCompare(b.firstAt));
}

/** 게시물 상태별 개수(공개·예약·초안·숨김) */
export async function countPostsByStatus(): Promise<Record<ViewStatus, number>> {
  const supabase = await createOperatorClient();
  const { data } = await supabase.from("posts").select("status, published_at");
  const now = Date.now();
  const counts: Record<ViewStatus, number> = { published: 0, scheduled: 0, draft: 0, hidden: 0 };
  for (const p of data ?? []) counts[viewStatus(p.status, p.published_at, now)]++;
  return counts;
}
