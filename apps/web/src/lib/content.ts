// 방문자 화면이 읽는 공개 데이터. 결과를 캐시해 두고, 운영자가 저장하면 CONTENT_TAG로 새로 고친다.
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { avatarUrl } from "./avatar";
import { addDays, formatPrice, levelStepOf, parsePostKey, postPath, regionOf, scheduleLastDay, thumbPathOf, toSeoulDate, type ScheduleKind, type TagKind } from "@duckeep/shared";
import { parsePerks, type Perk } from "@/lib/perks";
import { selectPost, toPostDetail, type PostDetail } from "@/lib/post";
import { allRows } from "@/lib/supabase/all-rows";
import { CONTENT_TAG, createPublicClient, mediaUrl } from "@/lib/supabase/public";

type CacheProfile = { stale: number; revalidate: number; expire: number };
/** Next의 "hours" 프로필과 같은 값(5분·1시간·1일) */
const HOURS: CacheProfile = { stale: 300, revalidate: 3600, expire: 86400 };

/**
 * 공개 화면 캐시 시간. 보통 1시간이지만, 한 시간 안에 예약 공개가 있으면 그 시각에 바로 새로 읽게 줄인다
 * (예약한 게시물이 SNS에 올린 시각에 맞춰 보이도록).
 */
async function contentLife(): Promise<CacheProfile> {
  const { data } = await createPublicClient().rpc("next_publish_at");
  if (!data) return HOURS;
  const secs = Math.ceil((Date.parse(data) - Date.now()) / 1000);
  if (!Number.isFinite(secs) || secs >= 3600) return HOURS;
  const wait = Math.max(secs, 1);
  return { stale: 30, revalidate: wait, expire: wait + 1 };
}

type CardRow = {
  id: number;
  number: number | null;
  slug: string | null;
  title: string;
  summary: string;
  cover_path: string | null;
  cover_thumb_path?: string | null;
  published_at: string | null;
};
type CardSeries = { slug: string; name: string; number_format: string | null };

/** 게시물 한 줄 → 목록 카드 */
function toPostCard(p: CardRow, s: CardSeries): PostCard {
  const coverUrl = mediaUrl(p.cover_path);
  return {
    id: p.id,
    href: postPath(s.slug, p),
    title: p.title,
    summary: p.summary,
    // 번호는 주소에만 쓰고 화면에는 보이지 않는다
    label: null,
    seriesName: s.name,
    coverUrl,
    thumbUrl: mediaUrl(p.cover_thumb_path) ?? coverUrl,
    publishedAt: p.published_at,
  };
}

const CARD_COLUMNS = "id, number, slug, title, summary, cover_path, cover_thumb_path, published_at";

export type SiteProfile = {
  name: string;
  bio: string;
  avatarUrl: string | null;
  links: { label: string; url: string }[];
  affiliateNotice: string;
};

export async function getSiteProfile(): Promise<SiteProfile> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("hours");

  const supabase = createPublicClient();
  const { data } = await supabase.from("site_profile").select("name, bio, avatar_path, links, affiliate_notice").eq("id", 1).maybeSingle();
  const links = Array.isArray(data?.links)
    ? (data.links as unknown[]).filter(
        (l): l is { label: string; url: string } =>
          typeof l === "object" && l !== null && typeof (l as { label?: unknown }).label === "string" && typeof (l as { url?: unknown }).url === "string",
      )
    : [];
  return {
    name: data?.name ?? "Duckeep",
    bio: data?.bio ?? "",
    avatarUrl: mediaUrl(data?.avatar_path),
    links,
    affiliateNotice: data?.affiliate_notice ?? "",
  };
}

export type PostCard = {
  id: number;
  href: string;
  title: string;
  summary: string;
  label: string | null;
  seriesName: string;
  coverUrl: string | null;
  /** 목록용 작은 사진(없으면 대표 사진) */
  thumbUrl: string | null;
  publishedAt: string | null;
  /** 시리즈 목록에서만: 판매 중인 항목의 가장 낮은 가격("12,900원"). 가격이 없으면 null */
  priceText?: string | null;
};

export async function getLatestPosts(limit = 12): Promise<PostCard[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(await contentLife());

  const supabase = createPublicClient();
  const { data } = await supabase
    .from("posts")
    .select(`${CARD_COLUMNS}, series!inner(slug, name, number_format)`)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(limit);

  return (data ?? []).map((p) => toPostCard(p, p.series));
}

/** 게시물 하나. 공개된 것만. 없으면 null */
export async function getPost(seriesSlug: string, key: string): Promise<PostDetail | null> {
  "use cache";
  cacheTag(CONTENT_TAG);

  const parsed = parsePostKey(key);
  const { data } =
    parsed && /^[a-z][a-z0-9-]{0,19}$/.test(seriesSlug)
      ? await selectPost(createPublicClient(), { seriesSlug, ...parsed })
      : { data: null };
  // 없는 게시물은 짧게만 기억한다(예약 공개·막 공개한 게시물이 "없음"으로 오래 남지 않게)
  cacheLife(data ? await contentLife() : { stale: 30, revalidate: 30, expire: 60 });
  return data ? toPostDetail(data) : null;
}

/** 빌드 때 미리 만들어 둘 게시물 주소. 최근 공개 게시물 50개 */
export async function getRecentPostParams(): Promise<{ series: string; key: string }[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(await contentLife());

  const { data } = await createPublicClient()
    .from("posts")
    .select("number, slug, series!inner(slug)")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(50);
  return (data ?? []).map((p) => ({ series: p.series.slug, key: String(p.number ?? p.slug) }));
}

export type SearchResult = {
  posts: PostCard[];
  tags: { id: number; name: string }[];
  /** 이름·장소·태그가 맞는 일정(지난 90일 안에 끝났거나 앞으로 열리는 것) */
  schedules: ScheduleCard[];
};

/** 띄어쓰기·대소문자·기호를 빼고 비교한다("블루 록" = "블루록", "ハイキュー!!" = "ハイキュー") */
export const searchKey = (s: string) => s.toLowerCase().replace(/[\s·:!！?？~\-_.,'"「」『』《》<>()]/g, "");

/**
 * 검색. 게시물(제목·요약·태그·아이템)·일정(이름·장소·태그)과, 이름이 맞는 태그.
 * 검색어가 작품 이름이나 같은 말(예: 전독시)에 걸리면 그 작품의 이름·같은 말로도 제목을 찾는다
 * (태그를 안 단 글도 제목에 "전지적 독자 시점"이 있으면 나오게).
 */
export async function searchContent(query: string): Promise<SearchResult> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("minutes");

  const q = query.trim().slice(0, 100);
  if (!q) return { posts: [], tags: [], schedules: [] };
  const key = searchKey(q);
  const supabase = createPublicClient();

  // 작품·캐릭터 태그 중 이름이나 같은 말에 검색어가 들어간 것(부분 일치)
  const fandom = await getFandomTags();
  const matched = key ? fandom.filter((t) => [t.name, ...t.aliases].some((n) => searchKey(n).includes(key))) : [];
  // 제목에서 찾을 말: 검색어 + 걸린 작품의 이름·같은 말(너무 많으면 앞의 것만)
  const terms = [...new Set([q, ...matched.flatMap((t) => [t.name, ...t.aliases])])].slice(0, 6);

  const escaped = q.replace(/[\\%_]/g, (c) => `\\${c}`);
  const [postsRes, tagsRes, seriesRes] = await Promise.all([
    Promise.all(terms.map((term) => supabase.rpc("search_posts", { q: term }))),
    // 태그 목록: 이름 부분 일치 + 같은 말 정확히 일치(작품·캐릭터는 위에서 부분 일치로 이미 찾았다)
    supabase
      .from("tags")
      .select("id, name")
      .or(`name.ilike.%${escaped.replace(/[,()]/g, " ")}%,aliases.cs.{"${q.replace(/["\\{},]/g, "")}"}`)
      .order("name")
      .limit(10),
    supabase.from("series").select("id, slug, name, number_format"),
  ]);

  const series = new Map((seriesRes.data ?? []).map((s) => [s.id, s]));
  const seen = new Set<number>();
  const posts: PostCard[] = postsRes
    .flatMap((r) => r.data ?? [])
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""))
    .flatMap((p) => {
      const s = series.get(p.series_id);
      if (!s || seen.has(p.id)) return [];
      seen.add(p.id);
      return [toPostCard(p, s)];
    });

  // 태그 칩: DB에서 찾은 것 + 같은 말 부분 일치로 찾은 작품(이름순, 10개까지)
  const tagById = new Map((tagsRes.data ?? []).map((t) => [t.name, t]));
  if (matched.length) {
    const { data: extra } = await supabase.from("tags").select("id, name").in("name", matched.map((t) => t.name)).limit(10);
    for (const t of extra ?? []) tagById.set(t.name, t);
  }
  const tags = [...tagById.values()].sort((a, b) => a.name.localeCompare(b.name, "ko")).slice(0, 10);

  // 일정: 캐시된 공개 일정에서 이름·장소·태그로 거른다(작품의 같은 말로 넓힌 말 포함)
  const keys = terms.map(searchKey).filter(Boolean);
  const has = (v: string | null | undefined) => !!v && keys.some((k) => searchKey(v).includes(k));
  const tagNames = new Set(tags.map((t) => t.name));
  const schedules = (await getSchedules())
    .filter((sc) => has(sc.title) || has(sc.place?.name) || sc.tags.some((t) => has(t.name) || has(t.work) || tagNames.has(t.name)))
    .slice(0, 30);
  return { posts, tags, schedules };
}

/** 검색칸 아래 "비슷한 검색어": 작품 이름과 같은 말(줄임말·일본어)만 */
export type SearchSuggestions = { works: { name: string; aliases: string[] }[] };

export async function getSearchSuggestions(): Promise<SearchSuggestions> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(await contentLife());

  const fandom = await getFandomTags();
  return { works: fandom.filter((t) => t.kind === "work").map((t) => ({ name: t.name, aliases: t.aliases })) };
}

export type MapPlace = {
  id: number;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  country: string;
  kind: "popup" | "cafe" | "shop" | "exhibition" | "other";
  /** 상설 매장이면 늘 보인다. 아니면 일정이 진행 중이거나 곧 시작할 때만 */
  isPermanent: boolean;
  /** 가장 늦게 끝나는 일정의 기간(없으면 null) */
  startsOn: string | null;
  endsOn: string | null;
  naverUrl: string | null;
  googleUrl: string | null;
  listId: number | null;
  posts: { id: number; href: string; title: string; label: string | null }[];
  /** 이 장소에서 열리는(열렸던) 공개 일정. 기간 표시(D-day)는 장소가 아니라 일정마다 한다 */
  schedules: { id: number; href: string; title: string; startsOn: string; endsOn: string | null; kind: string; monthOnly: boolean }[];
};

export type MapList = { id: number; name: string; googleUrl: string | null; naverUrl: string | null };

/** 지도 페이지: 공개 게시물에 쓰인 장소(RLS가 거른다)와 지역·주제별 저장 목록 */
export async function getMapData(): Promise<{ places: MapPlace[]; lists: MapList[] }> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(await contentLife());

  const supabase = createPublicClient();
  const [placesRes, listsRes] = await Promise.all([
    supabase
      .from("places")
      .select(
        "id, name, address, lat, lng, country, kind, is_permanent, naver_url, google_url, map_list_id, items(posts(id, number, slug, title, status, published_at, series(slug, number_format))), schedules(id, title, kind, starts_on, ends_on, month_only, post_id)",
      )
      .order("created_at", { ascending: false }),
    supabase.from("map_lists").select("id, name, google_url, naver_url").order("sort_order").order("id"),
  ]);

  const places: MapPlace[] = (placesRes.data ?? []).map((p) => {
    // 기간은 일정이 맡는다. 일정이 여럿이면 가장 늦게 끝나는 일정의 기간으로 장소를 보일지 정한다
    const schedules = [...(p.schedules ?? [])].sort((a, b) =>
      scheduleLastDay(b.starts_on, b.ends_on, b.kind, b.month_only).localeCompare(scheduleLastDay(a.starts_on, a.ends_on, a.kind, a.month_only)),
    );
    const period = schedules[0];
    // 일정으로 만든 추천 글은 일정 줄이 대신한다(기간이 보이는 쪽을 남긴다)
    const fromSchedule = new Set(schedules.flatMap((sc) => (sc.post_id != null ? [sc.post_id] : [])));
    const seen = new Set<number>();
    const posts = (p.items ?? []).flatMap((i) => {
      const post = i.posts;
      if (!post || post.status !== "published" || !post.series || seen.has(post.id) || fromSchedule.has(post.id)) return [];
      seen.add(post.id);
      return [{ id: post.id, href: postPath(post.series.slug, post), title: post.title, label: null }];
    });
    return {
      id: p.id,
      name: p.name,
      address: p.address,
      lat: p.lat,
      lng: p.lng,
      country: p.country,
      kind: p.kind,
      isPermanent: p.is_permanent,
      startsOn: period?.starts_on ?? null,
      endsOn: period ? scheduleLastDay(period.starts_on, period.ends_on, period.kind, period.month_only) : null,
      schedules: schedules.map((sc) => ({
        id: sc.id,
        href: `/schedule/${sc.id}`,
        title: sc.title,
        startsOn: sc.starts_on,
        endsOn: sc.ends_on,
        kind: sc.kind,
        monthOnly: sc.month_only,
      })),
      naverUrl: p.naver_url,
      googleUrl: p.google_url,
      listId: p.map_list_id,
      posts,
    };
  });

  return {
    places,
    lists: (listsRes.data ?? []).map((l) => ({ id: l.id, name: l.name, googleUrl: l.google_url, naverUrl: l.naver_url })),
  };
}

export type SeriesSummary = { slug: string; name: string; count: number };

/** 공개 게시물이 있는 시리즈 목록(홈의 시리즈 바로가기) */
export async function getSeriesList(): Promise<SeriesSummary[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(await contentLife());

  const { data } = await createPublicClient()
    .from("series")
    .select("slug, name, sort_order, posts(count)")
    .eq("is_active", true)
    .eq("posts.status", "published")
    .order("sort_order");
  return (data ?? [])
    .map((s) => ({ slug: s.slug, name: s.name, count: s.posts[0]?.count ?? 0 }))
    .filter((s) => s.count > 0);
}

/** 시리즈 하나와 그 공개 게시물(최신순) */
export async function getSeriesPosts(slug: string): Promise<{ name: string; posts: PostCard[] } | null> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(await contentLife());

  if (!/^[a-z][a-z0-9-]{0,19}$/.test(slug)) return null;
  const supabase = createPublicClient();
  const { data: series } = await supabase.from("series").select("id, slug, name, number_format").eq("slug", slug).maybeSingle();
  if (!series) return null;
  const { data } = await supabase
    .from("posts")
    .select(`${CARD_COLUMNS}, items(price, currency)`)
    .eq("series_id", series.id)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(200);
  return {
    name: series.name,
    posts: (data ?? []).map((p) => {
      // 원화 가격이 있으면 가장 낮은 값, 없으면 다른 통화 중 첫 값
      const priced = (p.items ?? []).filter((i) => i.price != null).sort((a, b) => Number(a.currency !== "KRW") - Number(b.currency !== "KRW") || (a.price ?? 0) - (b.price ?? 0));
      return { ...toPostCard(p, series), priceText: priced[0] ? formatPrice(priced[0].price, priced[0].currency) : null };
    }),
  };
}

/** 추천 전체: 모든 시리즈의 공개 게시물(최신순) */
export async function getAllSeriesPosts(): Promise<PostCard[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(await contentLife());

  const { data } = await createPublicClient()
    .from("posts")
    .select(`${CARD_COLUMNS}, items(price, currency), series!inner(slug, name, number_format, is_active)`)
    .eq("status", "published")
    .eq("series.is_active", true)
    .order("published_at", { ascending: false })
    .limit(200);
  return (data ?? []).map((p) => {
    const priced = (p.items ?? []).filter((i) => i.price != null).sort((a, b) => Number(a.currency !== "KRW") - Number(b.currency !== "KRW") || (a.price ?? 0) - (b.price ?? 0));
    return { ...toPostCard(p, p.series), priceText: priced[0] ? formatPrice(priced[0].price, priced[0].currency) : null };
  });
}

/** 사이트맵용: 공개 게시물 주소와 수정 시각 */
export async function getSitemapPosts(): Promise<{ path: string; updatedAt: string }[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(await contentLife());

  const { data } = await createPublicClient()
    .from("posts")
    .select("number, slug, updated_at, series!inner(slug)")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(5000);
  return (data ?? []).map((p) => ({ path: postPath(p.series.slug, p), updatedAt: p.updated_at }));
}

export type TagPage = {
  name: string;
  kind: TagKind;
  aliases: string[];
  /** 캐릭터면 속한 작품 */
  work: string | null;
  /** 작품이면 속한 캐릭터(이름순) */
  characters: string[];
  posts: PostCard[];
};

/**
 * 태그 하나와 그 태그가 붙은 공개 게시물(최신순). 태그가 없으면 null.
 * 작품 태그는 속한 캐릭터 태그가 붙은 게시물도 함께 모은다(예: #치이카와 → #우사기 게시물도).
 */
export async function getTagPosts(name: string): Promise<TagPage | null> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(await contentLife());

  const tagName = name.trim().slice(0, 40);
  if (!tagName) return null;
  const supabase = createPublicClient();
  const { data: tag } = await supabase.from("tags").select("id, name, aliases, kind, work:work_id(name)").eq("name", tagName).maybeSingle();
  if (!tag) return null;
  const { data: chars } =
    tag.kind === "work" ? await supabase.from("tags").select("id, name").eq("work_id", tag.id).order("name") : { data: [] };
  const tagIds = [tag.id, ...(chars ?? []).map((c) => c.id)];
  const { data } = await supabase
    .from("posts")
    .select(`${CARD_COLUMNS}, series!inner(slug, name, number_format), post_tags!inner(tag_id)`)
    .eq("status", "published")
    .in("post_tags.tag_id", tagIds)
    .order("published_at", { ascending: false })
    .limit(200);
  const seen = new Set<number>();
  const posts = (data ?? []).filter((p) => !seen.has(p.id) && seen.add(p.id)).map((p) => toPostCard(p, p.series));
  return {
    name: tag.name,
    kind: tag.kind,
    aliases: tag.aliases ?? [],
    work: tag.work?.name ?? null,
    characters: (chars ?? []).map((c) => c.name),
    posts,
  };
}

/** 빌드 때 미리 만들어 둘 태그 주소(게시물이 많은 태그 위주) */
export async function getPopularTagNames(): Promise<string[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(await contentLife());

  const { data } = await createPublicClient().from("post_tags").select("tags(name)").limit(500);
  const counts = new Map<string, number>();
  for (const r of data ?? []) if (r.tags) counts.set(r.tags.name, (counts.get(r.tags.name) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([n]) => n);
}

// ───────── 일정 ─────────

export type ScheduleTag = { name: string; kind: TagKind; work: string | null };

export type ScheduleCard = {
  id: number;
  href: string;
  kind: ScheduleKind;
  title: string;
  startsOn: string;
  endsOn: string | null;
  startsAt: string | null;
  /** 날짜가 월까지만 정해진 판매(startsOn은 그달 1일) */
  monthOnly: boolean;
  place: { id: number; name: string; country: string; naverUrl: string | null; googleUrl: string | null } | null;
  /** 장소 목록에 없이 이름만 적은 장소(예: "전국 ○○ 매장") */
  placeText: string | null;
  /** 거르기용 지역("서울 마포구", "부산", "수원시", "온라인"). 장소를 글로만 적었으면 null */
  region: string | null;
  tags: ScheduleTag[];
  thumbUrl: string | null;
  /** 공개된 때(ISO). "새로 올라온" 목록의 순서 */
  publishedAt: string | null;
};

/** 일정 상세의 올린 사람·제보자(덕킵 회원) */
export type ScheduleAuthor = { id: string; nickname: string; threads: string | null; avatar: string | null; levelStep: number };

export type ScheduleDetail = ScheduleCard & {
  note: string;
  /** 특전 단계(조건 → 받는 것)와 참고(중복 수령 불가 등) */
  perks: Perk[];
  perkNote: string;
  sourceUrl: string | null;
  buyUrl: string | null;
  /** 사진 출처(사진을 찍거나 처음 올린 곳) */
  imageCredit: string | null;
  place: (ScheduleCard["place"] & { address: string; lat: number | null; lng: number | null }) | null;
  post: { href: string; title: string } | null;
  coverUrl: string | null;
  /** 넘겨 볼 이미지들(첫 장이 대표). 일정에 넣은 이미지, 없으면 연결된 게시물의 이미지 */
  imageUrls: string[];
  /** 등록된 장소가 없을 때 회원이 글로 적은 장소 */
  placeText: string | null;
  /** 회원이 올린 일정이면 그 회원(운영자가 올린 일정은 null). threads는 운영자가 확인한 스레드 아이디 */
  author: ScheduleAuthor | null;
  /** 제보자: 운영자가 제보받아 올린 일정에서, 그 스레드 아이디로 인증한 회원이 있을 때만 */
  reporter: ScheduleAuthor | null;
  /** 회원이 아니어도 이름 공개를 허락한 제보자(협업 계정)의 스레드 아이디. reporter가 있으면 null */
  reporterHandle: string | null;
};

const SCHEDULE_COLUMNS =
  "id, kind, title, starts_on, ends_on, starts_at, month_only, place_text, published_at, created_at, places(id, name, country, address, naver_url, google_url), schedule_tags(tags(name, kind, work:work_id(name))), image_paths, posts(cover_path, cover_thumb_path)";

type ScheduleRow = {
  id: number;
  kind: ScheduleKind;
  title: string;
  starts_on: string;
  ends_on: string | null;
  starts_at: string | null;
  month_only?: boolean;
  place_text?: string | null;
  places: { id: number; name: string; country: string; address: string; naver_url: string | null; google_url: string | null } | null;
  schedule_tags: { tags: { name: string; kind: TagKind; work: { name: string } | null } | null }[];
  image_paths: string[];
  posts: { cover_path: string | null; cover_thumb_path: string | null } | null;
  published_at?: string | null;
  created_at?: string | null;
};

function toScheduleCard(r: ScheduleRow): ScheduleCard {
  return {
    id: r.id,
    href: `/schedule/${r.id}`,
    kind: r.kind,
    title: r.title,
    startsOn: r.starts_on,
    endsOn: r.ends_on,
    startsAt: r.starts_at ? r.starts_at.slice(0, 5) : null,
    monthOnly: !!r.month_only,
    place: r.places
      ? { id: r.places.id, name: r.places.name, country: r.places.country, naverUrl: r.places.naver_url, googleUrl: r.places.google_url }
      : null,
    placeText: r.place_text ?? null,
    region: r.places ? regionOf(r.places.address, r.places.country) : !r.place_text && (r.kind === "release" || r.kind === "preorder") ? "온라인" : null,
    tags: r.schedule_tags.flatMap((st) => (st.tags ? [{ name: st.tags.name, kind: st.tags.kind, work: st.tags.work?.name ?? null }] : [])),
    // 일정에 넣은 첫 이미지가 대표. 없으면 연결된 게시물의 대표 사진
    thumbUrl: r.image_paths?.[0]
      ? (mediaUrl(thumbPathOf(r.image_paths[0])) ?? mediaUrl(r.image_paths[0]))
      : (mediaUrl(r.posts?.cover_thumb_path) ?? mediaUrl(r.posts?.cover_path)),
    publishedAt: r.published_at ?? r.created_at ?? null,
  };
}

/**
 * 공개 일정(지난 90일 안에 끝났거나 앞으로 열리는 것). 시작일 순.
 * 오늘 기준으로 이번 주·다가오는·지난을 나누는 건 화면(브라우저)에서 한다(캐시된 결과의 "오늘"이 바뀌므로).
 */
export async function getSchedules(): Promise<ScheduleCard[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(await contentLife());

  const since = addDays(toSeoulDate(new Date().toISOString()), -90);
  // 개수로 자르지 않는다(예전 500개 제한은 일정이 늘면 먼 날짜 일정부터 소리 없이 빠졌다)
  const supabase = createPublicClient();
  const data = await allRows((from, to) =>
    supabase
      .from("schedules")
      .select(SCHEDULE_COLUMNS)
      .or(`ends_on.gte.${since},and(ends_on.is.null,starts_on.gte.${since})`)
      .order("starts_on")
      .order("id")
      .range(from, to),
  );
  return (data as unknown as ScheduleRow[]).map(toScheduleCard);
}

/** 일정 하나. 없거나 공개 전이면 null */
export async function getSchedule(id: number): Promise<ScheduleDetail | null> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(await contentLife());

  if (!Number.isInteger(id) || id <= 0) return null;
  const { data } = await createPublicClient()
    .from("schedules")
    .select(
      "id, kind, title, starts_on, ends_on, starts_at, month_only, note, perks, perk_note, source_url, buy_url, image_credit, place_text, author_id, image_paths, places(id, name, country, naver_url, google_url, address, lat, lng), schedule_tags(tags(name, kind, work:work_id(name))), posts(number, slug, title, cover_path, cover_thumb_path, card_paths, series(slug))",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const row = data as unknown as ScheduleRow & {
    note: string;
    perks: unknown;
    perk_note: string;
    source_url: string | null;
    image_credit: string | null;
    buy_url: string | null;
    place_text: string | null;
    author_id: string | null;
    places: (ScheduleRow["places"] & { address: string; lat: number | null; lng: number | null }) | null;
    posts: { number: number | null; slug: string | null; title: string; cover_path: string | null; cover_thumb_path: string | null; card_paths: string[] | null; series: { slug: string } | null } | null;
  };
  const card = toScheduleCard(row);
  const own = row.image_paths ?? [];
  const imageUrls = (own.length ? own : (row.posts?.card_paths ?? [])).flatMap((p) => mediaUrl(p) ?? []);
  // 활동명은 profiles에 있다(운영자는 profiles가 없어서 null).
  // 제보자는 아이디를 공개하지 않고, 그 아이디로 스레드 인증한 회원이 있을 때만 회원 id를 받는다
  const pub = createPublicClient();
  const { data: reporterId } = await pub.rpc("schedule_reporter_member", { p_schedule: row.id });
  // 인증한 회원이 없으면: 이름 공개를 허락한 제보자 아이디(허락 안 했으면 null)
  const { data: reporterHandle } = reporterId ? { data: null } : await pub.rpc("schedule_reporter_public", { p_schedule: row.id });
  const [{ data: author }, { data: reporter }] = await Promise.all([
    row.author_id ? pub.from("profiles").select("id, nickname, threads_handle, avatar_path").eq("id", row.author_id).maybeSingle() : Promise.resolve({ data: null }),
    reporterId ? pub.from("profiles").select("id, nickname, threads_handle, avatar_path").eq("id", reporterId).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  // 올린 사람·제보자의 깃털 단계(알·아기 오리…, 운영자는 운영자 오리). 일정 화면은 한 시간 캐시라 조금 늦게 바뀔 수 있다
  const people = [author?.id, reporter?.id].filter((v): v is string => !!v);
  const { data: counts } = people.length ? await pub.rpc("member_feather_counts", { p_users: people }) : { data: [] };
  const stepOf = new Map((counts ?? []).map((c) => [c.user_id, levelStepOf(c.feathers, c.operator)]));
  const toPerson = (p: { id: string; nickname: string; threads_handle: string | null; avatar_path: string | null } | null): ScheduleAuthor | null =>
    p ? { id: p.id, nickname: p.nickname, threads: p.threads_handle, avatar: avatarUrl(p.avatar_path), levelStep: stepOf.get(p.id) ?? 1 } : null;
  return {
    ...card,
    note: row.note,
    perks: parsePerks(row.perks),
    perkNote: row.perk_note,
    sourceUrl: row.source_url,
    imageCredit: row.image_credit,
    buyUrl: row.buy_url,
    place: row.places && card.place ? { ...card.place, address: row.places.address, lat: row.places.lat, lng: row.places.lng } : null,
    post: row.posts?.series ? { href: postPath(row.posts.series.slug, row.posts), title: row.posts.title } : null,
    coverUrl: imageUrls[0] ?? mediaUrl(row.posts?.cover_path),
    imageUrls,
    placeText: row.place_text,
    author: toPerson(author),
    reporter: toPerson(reporter),
    reporterHandle: reporter ? null : (reporterHandle ?? null),
  };
}

/** 최애(작품·캐릭터) 태그와 각 태그의 공개 일정 수. 홈의 최애 칩과 일정 필터에 쓴다 */
export async function getFandomTags(): Promise<{ name: string; kind: TagKind; work: string | null; aliases: string[] }[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(await contentLife());

  const { data } = await createPublicClient()
    .from("tags")
    .select("name, kind, aliases, work:work_id(name)")
    .in("kind", ["work", "character"])
    .order("name");
  return (data ?? []).map((t) => ({ name: t.name, kind: t.kind, work: t.work?.name ?? null, aliases: t.aliases ?? [] }));
}

/** 공개된 게시물·일정에 쓰인 장소(회원이 일정 올릴 때 고르는 목록) */
export async function getPublicPlaces(): Promise<{ id: number; name: string; country: string }[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife(await contentLife());

  const { data } = await createPublicClient().from("places").select("id, name, country").order("name").limit(500);
  return data ?? [];
}

/**
 * 화면을 미리 그린 날(서울). 브라우저가 오늘 날짜를 알기 전 첫 화면에 쓴다.
 * 없으면 첫 화면은 끝난 일정까지 세었다가(132개) 브라우저에서 다시 세어 숫자가 바뀌어 보인다(131개).
 * 자정 무렵 미리 그린 화면이면 하루 어긋날 수 있지만, 브라우저가 곧바로 오늘 날짜로 고친다.
 */
export async function getRenderDay(): Promise<string> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("hours");
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}
