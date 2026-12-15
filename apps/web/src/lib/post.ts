// 게시물 한 개를 화면에 그릴 모양으로 바꾼다. 방문자 화면(공개 연결)과 미리보기(운영자 연결)가 함께 쓴다.
import type { SupabaseClient } from "@supabase/supabase-js";
import { isCoupangUrl, postPath, scheduleLastDay, type Database, type Enums } from "@duckeep/shared";
import { mediaUrl } from "@/lib/supabase/public";

export const POST_SELECT = `
  id, number, slug, title, summary, cover_path, cover_thumb_path, card_paths, source_url, status, published_at,
  series!inner(slug, name, number_format),
  post_tags(tags(id, name)),
  items(id, kind, sort_order, title, image_path, url, note, disclosure, status, price, currency, price_checked_on, seller, body, copy_texts,
    places(name, address, naver_url, google_url, schedules(starts_on, ends_on)))
` as const;

export type ItemView = {
  id: number;
  kind: Enums<"item_kind">;
  title: string;
  imageUrl: string | null;
  url: string | null;
  note: string;
  disclosure: Enums<"disclosure">;
  status: Enums<"item_status">;
  price: number | null;
  currency: string;
  priceCheckedOn: string | null;
  seller: string | null;
  body: string;
  copyTexts: string[];
  place: {
    name: string;
    address: string;
    naverUrl: string | null;
    googleUrl: string | null;
    startsOn: string | null;
    endsOn: string | null;
  } | null;
};

export type PostDetail = {
  id: number;
  href: string;
  title: string;
  summary: string;
  label: string | null;
  seriesName: string;
  seriesHref: string;
  coverUrl: string | null;
  /** 목록·찜용 작은 사진 */
  thumbUrl: string | null;
  /** 카드뉴스 이미지들(대표 사진 포함, 순서대로). 없으면 빈 배열 */
  cardUrls: string[];
  sourceUrl: string | null;
  status: Enums<"post_status">;
  publishedAt: string | null;
  tags: { id: number; name: string }[];
  items: ItemView[];
  /** 쿠팡 파트너스 링크가 있다 → 쿠팡 문구 */
  hasCoupang: boolean;
  /** 쿠팡 말고 다른 제휴 링크가 있다 → 사이트 정보의 제휴 안내 문구 */
  hasOtherAffiliate: boolean;
  hasSponsored: boolean;
};

type Client = SupabaseClient<Database>;

/** select(POST_SELECT) 결과 한 줄 → PostDetail */
export function toPostDetail(row: NonNullable<Awaited<ReturnType<typeof selectPost>>["data"]>): PostDetail {
  const items: ItemView[] = [...(row.items ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
    .map((i) => ({
      id: i.id,
      kind: i.kind,
      title: i.title,
      imageUrl: mediaUrl(i.image_path),
      url: i.url,
      note: i.note,
      disclosure: i.disclosure,
      status: i.status,
      price: i.price,
      currency: i.currency,
      priceCheckedOn: i.price_checked_on,
      seller: i.seller,
      body: i.body,
      copyTexts: i.copy_texts,
      place: i.places
        ? {
            name: i.places.name,
            address: i.places.address,
            naverUrl: i.places.naver_url,
            googleUrl: i.places.google_url,
            // 기간은 일정이 맡는다. 가장 늦게 끝나는 공개 일정의 기간을 보여 준다
            ...placePeriod(i.places.schedules ?? []),
          }
        : null,
    }));

  return {
    id: row.id,
    href: postPath(row.series.slug, row),
    title: row.title,
    summary: row.summary,
    label: null,
    seriesName: row.series.name,
    seriesHref: `/${row.series.slug}`,
    coverUrl: mediaUrl(row.cover_path),
    thumbUrl: mediaUrl(row.cover_thumb_path) ?? mediaUrl(row.cover_path),
    cardUrls: (row.card_paths ?? []).flatMap((p) => mediaUrl(p) ?? []),
    sourceUrl: row.source_url,
    status: row.status,
    publishedAt: row.published_at,
    tags: (row.post_tags ?? []).flatMap((pt) => (pt.tags ? [pt.tags] : [])).sort((a, b) => a.name.localeCompare(b.name, "ko")),
    items,
    hasCoupang: items.some((i) => i.disclosure === "affiliate" && isCoupangUrl(i.url)),
    hasOtherAffiliate: items.some((i) => i.disclosure === "affiliate" && !isCoupangUrl(i.url)),
    hasSponsored: items.some((i) => i.disclosure === "sponsored"),
  };
}

/** 게시물 하나를 고르는 쿼리. 어떤 연결로 부르느냐에 따라 공개 게시물만 또는 초안까지 보인다(RLS) */
export function selectPost(client: Client, by: { id: number } | { seriesSlug: string; number: number } | { seriesSlug: string; slug: string }) {
  let q = client.from("posts").select(POST_SELECT);
  if ("id" in by) q = q.eq("id", by.id);
  else {
    q = q.eq("series.slug", by.seriesSlug);
    q = "number" in by ? q.eq("number", by.number) : q.eq("slug", by.slug);
  }
  return q.maybeSingle();
}

function placePeriod(schedules: { starts_on: string; ends_on: string | null }[]): { startsOn: string | null; endsOn: string | null } {
  const last = [...schedules].sort((a, b) => scheduleLastDay(b.starts_on, b.ends_on).localeCompare(scheduleLastDay(a.starts_on, a.ends_on)))[0];
  return last ? { startsOn: last.starts_on, endsOn: scheduleLastDay(last.starts_on, last.ends_on) } : { startsOn: null, endsOn: null };
}
