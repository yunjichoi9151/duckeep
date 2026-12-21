// 관리자 화면이 읽는 데이터. 운영자 로그인 연결로 읽어서 초안·숨김까지 보인다(RLS의 is_admin).
// 캐시하지 않는다. 고친 내용이 바로 보여야 한다.
import { allRows } from "@/lib/supabase/all-rows";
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
export type AdminSchedule = Tables<"schedules"> & { reporterHandle?: string | null; tags: string[]; placeName: string | null; authorName: string | null; byMember: boolean };

/** 관리 화면의 일정 목록(시작일이 늦은 것부터) */
export async function listSchedules(): Promise<AdminSchedule[]> {
  const supabase = await createOperatorClient();
  const [{ data }, operators] = await Promise.all([
    allRows((from, to) =>
      supabase.from("schedules").select("*, places(name), schedule_tags(tags(name))").order("starts_on", { ascending: false }).order("id").range(from, to),
    ).then((data) => ({ data })),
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
  const [operators, { data: reporter }] = await Promise.all([
    s.author_id ? operatorIds() : Promise.resolve(new Set<string>()),
    supabase.from("schedule_reporters").select("handle").eq("schedule_id", id).maybeSingle(),
  ]);
  return {
    ...s,
    reporterHandle: reporter?.handle ?? null,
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
  daily: { date: string; visits: number; views: number; clicks: number }[];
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

type Counts = Record<string, number>;
type RawStats = {
  totals?: Counts;
  groups?: Record<string, Counts>;
  ids?: Record<string, Counts>;
  searches?: { query: string; count: number; zero: boolean }[];
  marketQueries?: { query: string; count: number }[];
};
const ranked = (m: Counts | undefined) => Object.entries(m ?? {}).sort((a, b) => b[1] - a[1]);
const idMap = (m: Counts | undefined) => new Map(Object.entries(m ?? {}).map(([k, v]) => [Number(k), v]));

/** 최근 며칠의 방문·조회·클릭·길찾기·검색 기록을 센다. 세는 일은 DB 함수(admin_event_stats)가 하고, 여기서는 이름을 붙인다 */
/** 회원과 활동(운영자 계정은 뺀다). 방문 기록(events)과 달리 회원 데이터 표에서 바로 센다 */
export type Growth = {
  members: number;
  newMembers: number;
  /** 알림을 켠 회원(기기가 하나라도 있으면) */
  pushMembers: number;
  /** 저장·관심 작품을 계정에 맞춘 회원 */
  saverMembers: number;
  memberSchedules: number;
  notes: number;
  brags: number;
};

export async function getGrowth(days = 30): Promise<Growth> {
  const db = createAdminClient();
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const ops = [...(await operatorIds())];
  const notOps = ops.length ? `(${ops.join(",")})` : "(00000000-0000-0000-0000-000000000000)";
  const head = { count: "exact" as const, head: true };
  const [members, newMembers, push, saves, schedules, notes, brags] = await Promise.all([
    db.from("profiles").select("id").not("id", "in", notOps).limit(100000),
    db.from("profiles").select("id", head).not("id", "in", notOps).gte("created_at", since),
    db.from("push_subscriptions").select("user_id").not("user_id", "in", notOps).limit(10000),
    db.from("member_saves").select("user_id").not("user_id", "in", notOps).limit(20000),
    db.from("schedules").select("id", head).not("author_id", "is", null).not("author_id", "in", notOps).gte("created_at", since),
    db.from("schedule_notes").select("id", head).not("author_id", "in", notOps).gte("created_at", since),
    db.from("brags").select("id", head).not("author_id", "in", notOps).gte("created_at", since),
  ]);
  // 알림·저장은 회원(profiles)인 사람만 센다(관리자 계정 등은 빠진다)
  const memberIds = new Set((members.data ?? []).map((r) => r.id));
  const among = (rows: { user_id: string }[] | null) => new Set((rows ?? []).map((r) => r.user_id).filter((id) => memberIds.has(id))).size;
  return {
    members: memberIds.size,
    newMembers: newMembers.count ?? 0,
    pushMembers: among(push.data),
    saverMembers: among(saves.data),
    memberSchedules: schedules.count ?? 0,
    notes: notes.count ?? 0,
    brags: brags.count ?? 0,
  };
}

export async function getStats(days = 30): Promise<Stats> {
  const supabase = await createOperatorClient();
  const now = Date.now();
  const since = new Date(now - days * 86400000).toISOString();
  const { data } = await supabase.rpc("admin_event_stats", { since });
  const raw = (data ?? {}) as RawStats;
  const g = raw.groups ?? {};
  const totals = { visit: 0, view: 0, click: 0, route: 0, search: 0, save: 0, favorite: 0, calendar: 0, market: 0 };
  for (const [k, n] of Object.entries(raw.totals ?? {})) if (k in totals) totals[k as keyof typeof totals] = n;
  const dailyVisits = g.dailyVisits ?? {};
  const dailyViews = g.dailyViews ?? {};
  const dailyClicks = g.dailyClicks ?? {};
  const postViews = idMap(raw.ids?.postViews);
  const postClicks = idMap(raw.ids?.postClicks);
  const itemClicks = idMap(raw.ids?.itemClicks);
  const placeRoutes = idMap(raw.ids?.placeRoutes);
  const scheduleViews = idMap(raw.ids?.scheduleViews);
  const scheduleSaves = idMap(raw.ids?.scheduleSaves);
  const scheduleCalendars = idMap(raw.ids?.scheduleCalendars);

  const daily: Stats["daily"] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = seoulDay.format(new Date(now - i * 86400000));
    daily.push({ date, visits: dailyVisits[date] ?? 0, views: dailyViews[date] ?? 0, clicks: dailyClicks[date] ?? 0 });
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
    sources: ranked(sourceBasis === "visit" ? g.visitSources : g.viewSources).map(([source, count]) => ({ source, count })),
    sourceBasis,
    landings: ranked(g.landings).map(([page, count]) => ({ page, count })),
    daily,
    posts,
    items,
    places,
    schedules,
    favorites: ranked(g.favorites).map(([name, count]) => ({ name, count })),
    markets: ranked(g.markets).map(([market, count]) => ({ market, count, brags: g.marketBrags?.[market] ?? 0 })),
    marketQueries: raw.marketQueries ?? [],
    searches: raw.searches ?? [],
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
  /** 지난 30일 동안 찾았는데 결과가 없던 검색어(많이 찾은 순) */
  zeroSearches: { query: string; count: number }[];
  /** 장소가 목록에 없어서 글·지도 링크로만 받은 일정(장소로 등록하면 지도에 뜬다) */
  needsPlace: { id: number; title: string }[];
};

/** 관리 홈의 "할 일" */
export async function getTodo(): Promise<AdminTodo> {
  const supabase = await createOperatorClient();
  const seoulToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();

  const [searches, unplaced] = await Promise.all([
    supabase.from("events").select("query").eq("kind", "search").eq("result_count", 0).gte("created_at", since).limit(2000),
    supabase
      .from("schedules")
      .select("id, title")
      .is("place_id", null)
      .or("place_text.not.is.null,place_url.not.is.null")
      .or(`ends_on.gte.${seoulToday},and(ends_on.is.null,starts_on.gte.${seoulToday})`)
      .order("starts_on")
      .limit(50),
  ]);

  const counts = new Map<string, number>();
  for (const e of searches.data ?? []) {
    const q = e.query?.trim();
    if (q) counts.set(q, (counts.get(q) ?? 0) + 1);
  }

  return {
    zeroSearches: [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([query, count]) => ({ query, count })),
    needsPlace: (unplaced.data ?? []).map((sc) => ({ id: sc.id, title: sc.title })),
  };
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

/** 화면 오류 기록: 같은 오류(fingerprint)끼리 날짜를 합쳐 최근 것부터 */
export type ClientErrorGroup = {
  fingerprint: string;
  message: string;
  stack: string | null;
  page: string | null;
  device: string | null;
  count: number;
  days: number;
  firstAt: string;
  lastAt: string;
  /** 최근 24시간 안에 났는지 */
  recent: boolean;
};

export async function listClientErrors(): Promise<ClientErrorGroup[]> {
  const supabase = await createOperatorClient();
  const { data } = await supabase.from("client_errors").select("*").order("last_at", { ascending: false }).limit(1000);
  const groups = new Map<string, ClientErrorGroup>();
  for (const r of data ?? []) {
    const g = groups.get(r.fingerprint);
    if (!g) {
      groups.set(r.fingerprint, {
        fingerprint: r.fingerprint,
        message: r.message,
        stack: r.stack,
        page: r.page,
        device: r.device,
        count: r.count,
        days: 1,
        firstAt: r.first_at,
        lastAt: r.last_at,
        recent: Date.parse(r.last_at) > Date.now() - 86400_000,
      });
    } else {
      g.count += r.count;
      g.days += 1;
      if (r.first_at < g.firstAt) g.firstAt = r.first_at;
    }
  }
  return [...groups.values()];
}

/** 최근 24시간 동안 새로 난(또는 다시 난) 오류 가지 수 */
export async function countRecentClientErrors(): Promise<number> {
  const supabase = await createOperatorClient();
  const { data } = await supabase.from("client_errors").select("fingerprint").gte("last_at", new Date(Date.now() - 86400_000).toISOString());
  return new Set((data ?? []).map((r) => r.fingerprint)).size;
}

/** 관리 화면의 회원 목록: 활동명·스레드·가입일·마지막 로그인·로그인 방법·올린 것 수·정지 여부 */
export type AdminMember = {
  id: string;
  nickname: string;
  threads: string | null;
  joinedAt: string;
  lastSignInAt: string | null;
  login: string | null;
  schedules: number;
  brags: number;
  notes: number;
  banned: boolean;
  operator: boolean;
  avatarPath: string | null;
};

export async function listMembers(): Promise<AdminMember[]> {
  const admin = createAdminClient();
  const [{ data: profiles }, users, { data: sch }, { data: brg }, { data: nts }] = await Promise.all([
    admin.from("profiles").select("id, nickname, threads_handle, created_at, banned_at, is_operator, avatar_path").order("created_at", { ascending: false }).limit(1000),
    admin.auth.admin.listUsers({ perPage: 1000 }),
    admin.from("schedules").select("author_id").not("author_id", "is", null).limit(10000),
    admin.from("brags").select("author_id").limit(10000),
    admin.from("schedule_notes").select("author_id").limit(10000),
  ]);
  const count = (rows: { author_id: string | null }[] | null) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) if (r.author_id) m.set(r.author_id, (m.get(r.author_id) ?? 0) + 1);
    return m;
  };
  const s = count(sch);
  const b = count(brg);
  const n = count(nts);
  const auth = new Map((users.data?.users ?? []).map((u) => [u.id, u]));
  return (profiles ?? []).map((p) => {
    const u = auth.get(p.id);
    const login = (u?.app_metadata as { login?: string } | undefined)?.login ?? null;
    return {
      id: p.id,
      nickname: p.nickname,
      threads: p.threads_handle,
      joinedAt: p.created_at,
      lastSignInAt: u?.last_sign_in_at ?? null,
      login,
      schedules: s.get(p.id) ?? 0,
      brags: b.get(p.id) ?? 0,
      notes: n.get(p.id) ?? 0,
      banned: !!p.banned_at,
      operator: p.is_operator,
      avatarPath: p.avatar_path,
    };
  });
}
