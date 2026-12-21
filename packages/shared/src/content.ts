// 게시물 번호·주소·유입 경로처럼 화면과 서버가 똑같이 따라야 하는 규칙입니다.

/** "덕질템 #{n}" + 1 → "덕질템 #001". 번호 표기가 없는 시리즈는 null */
export function formatPostNumber(numberFormat: string | null, number: number | null): string | null {
  if (!numberFormat || number == null) return null;
  return numberFormat.replace("{n}", String(number).padStart(3, "0"));
}

/** 게시물 주소. 번호가 있으면 /pick/1, 없으면 /note/짧은이름 */
export function postPath(seriesSlug: string, post: { number: number | null; slug: string | null }): string {
  return `/${seriesSlug}/${post.number ?? post.slug}`;
}

/** 유입 경로. app: 홈 화면에 추가한 덕킵(앱)으로 연 것 */
export type EventSource = "threads" | "instagram" | "direct" | "other" | "app";

/** 방문 기록의 "처음 본 화면" 종류. DB events.page의 check 제약과 같은 목록 */
export const EVENT_PAGES = ["home", "map", "post", "series", "search", "saved", "tag", "other"] as const;
export type EventPage = (typeof EVENT_PAGES)[number];

/** 주소 경로 → 화면 종류. 게시물은 /시리즈/번호 두 칸, 시리즈 목록은 한 칸이다 */
export function pageKind(pathname: string): EventPage {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return "home";
  const [first] = parts;
  if (first === "map") return "map";
  if (first === "search") return "search";
  if (first === "saved") return "saved";
  if (first === "tag") return "tag";
  if (["admin", "contact", "privacy", "api"].includes(first)) return "other";
  if (parts.length === 1) return "series";
  if (parts.length === 2) return "post";
  return "other";
}

/** 어디서 들어왔는지. utm_source를 먼저 보고, 없으면 Referer 주소의 도메인을 본다 */
export function detectSource(utmSource: string | null | undefined, referer: string | null | undefined): EventSource {
  const s = (utmSource ?? "").toLowerCase();
  if (s.startsWith("threads")) return "threads";
  if (s === "ig" || s.startsWith("insta")) return "instagram";
  if (!referer) return s ? "other" : "direct";
  try {
    const host = new URL(referer).hostname;
    if (/(^|\.)threads\.(net|com)$/.test(host)) return "threads";
    if (/(^|\.)instagram\.com$/.test(host) || host === "l.instagram.com") return "instagram";
    return "other";
  } catch {
    return "other";
  }
}

/** 로그인 뒤 돌아갈 경로가 우리 사이트 안쪽인지 확인한다. 외부 주소로 튕겨 나가는 것을 막는다 */
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

/** 토큰 claims의 app_metadata에 운영자 표시가 있는지. app_metadata는 사용자가 바꿀 수 없다 */
export function isAdminClaims(claims: { app_metadata?: unknown } | null | undefined): boolean {
  const meta = claims?.app_metadata as { role?: unknown } | undefined;
  return meta?.role === "admin";
}

/** 게시물 주소의 두 번째 칸. 숫자면 회차 번호, 아니면 짧은 이름(한 장 정보) */
export function parsePostKey(key: string): { number: number } | { slug: string } | null {
  const decoded = decodeURIComponent(key);
  if (/^[1-9][0-9]{0,5}$/.test(decoded)) return { number: Number(decoded) };
  if (/^[a-z0-9][a-z0-9-]{0,59}$/.test(decoded)) return { slug: decoded };
  return null;
}

export const CURRENCIES = ["KRW", "JPY", "USD", "CNY", "TWD"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const CURRENCY_LABEL: Record<Currency, string> = { KRW: "원", JPY: "엔", USD: "달러", CNY: "위안", TWD: "대만 달러" };

/** 12900 → "12,900원", 엔화면 "¥1,650" */
export function formatPrice(price: number | null | undefined, currency: string = "KRW"): string | null {
  if (price == null) return null;
  const n = price.toLocaleString("ko-KR");
  switch (currency) {
    case "JPY":
      return `¥${n}`;
    case "USD":
      return `$${n}`;
    case "CNY":
      return `${n}위안`;
    case "TWD":
      return `NT$${n}`;
    default:
      return `${n}원`;
  }
}

/** 가격 확인한 지 오래됐나(기본 30일). today는 "2026-12-10" */
export function isPriceStale(checkedOn: string | null | undefined, today: string, days = 30): boolean {
  if (!checkedOn) return false;
  const a = Date.parse(`${checkedOn.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${today}T00:00:00Z`);
  return Number.isFinite(a) && Number.isFinite(b) && b - a > days * 86400000;
}

/**
 * 검색어가 게시물 번호인가. "3", "#003", "덕질템 3", "덕질템 #003", "장소#1" → { prefix, number }.
 * prefix는 번호 앞의 글자(시리즈 이름 등, 없으면 "")
 */
export function parseNumberQuery(q: string): { prefix: string; number: number } | null {
  const m = /^(.*?)\s*(?:#|no\.?\s*)?0*([1-9][0-9]{0,5})\s*(?:번|회)?$/i.exec(q.trim());
  if (!m) return null;
  const prefix = m[1].trim();
  // "우사기2"처럼 이름 끝에 숫자가 붙은 건 번호로 보지 않는다: 앞 글자가 있으면 #이나 띄어쓰기가 있어야 한다
  if (prefix && !/[#\s]/.test(q.trim().slice(prefix.length))) return null;
  return { prefix, number: Number(m[2]) };
}

/** "2026-12-10" → "12월 10일" (withYear면 "2026년 12월 10일"). 시간 값은 앞 10자리 날짜만 본다 */
export function formatDay(date: string | null | undefined, withYear = false): string | null {
  if (!date) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!m) return null;
  const [, y, mo, d] = m;
  const md = `${Number(mo)}월 ${Number(d)}일`;
  return withYear ? `${y}년 ${md}` : md;
}

/** 지금 서울의 연도("2026") */
export function seoulYear(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric" }).format(now);
}

/**
 * 날짜 표시: 올해면 "12월 17일", 다른 해면 "2027년 1월 12일".
 * 사이트가 오래되면 지난 일정·내년 일정이 섞이므로, 올해가 아닌 날짜에만 연도를 붙인다.
 * year(올해)는 부르는 쪽이 넘긴다: 화면은 브라우저의 오늘(useSeoulToday)로, 요청마다 그리는 서버 화면은 seoulYear()로.
 * 미리 그려 두는 화면(prerender)에서는 지금 시각을 쓸 수 없어서 year 없이 부르면 연도를 붙이지 않는다(해를 넘기는 기간의 끝만 붙는다).
 */
export function formatDate(date: string, year?: string | null): string {
  return formatDay(date, !!year && date.slice(0, 4) !== year) ?? date;
}

/** 시각(ISO) → 서울 기준 날짜 "2026-12-10" */
export function toSeoulDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(iso));
}

export type PeriodStatus = { label: string; state: "upcoming" | "ongoing" | "ended" };

/** 팝업·전시 기간 표시. today는 "2026-12-10"(서울 기준). 기간이 없으면 null */
export function periodStatus(startsOn: string | null, endsOn: string | null, today: string): PeriodStatus | null {
  if (!startsOn && !endsOn) return null;
  const day = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
  const t = day(today);
  if (endsOn && day(endsOn) < t) return { label: "종료", state: "ended" };
  if (startsOn && day(startsOn) > t) {
    const left = Math.round((day(startsOn) - t) / 86400000);
    return { label: `D-${left}`, state: "upcoming" };
  }
  if (endsOn) {
    const left = Math.round((day(endsOn) - t) / 86400000);
    return { label: left === 0 ? "오늘까지" : `진행 중 · ${left}일 남음`, state: "ongoing" };
  }
  return { label: "진행 중", state: "ongoing" };
}

export const PLACE_KIND_LABEL = { popup: "팝업", cafe: "카페", shop: "샵", exhibition: "전시", other: "기타" } as const;

/**
 * 태그 종류. 태그는 "누구의 팬인가"(작품·캐릭터)와 "어디서 사나"(브랜드·판매처)만 쓴다.
 * 장소는 장소 아이템, 굿즈 이름·종류는 제목·아이템에 둔다. 새로 친 태그는 '기타'(정리 필요)로 들어오고,
 * 쓰는 게시물이 없어지면 기타만 지운다.
 */
export const TAG_KIND_LABEL = { work: "작품", character: "캐릭터", brand: "브랜드·판매처", other: "기타" } as const;
export type TagKind = keyof typeof TAG_KIND_LABEL;

/** 구글맵 공유 주소에서 좌표를 찾는다(@위도,경도 · !3d위도!4d경도 · q=위도,경도). 없으면 null */
export function coordsFromGoogleMapsUrl(url: string): { lat: number; lng: number } | null {
  const patterns = [/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, /@(-?\d+\.\d+),(-?\d+\.\d+)/, /[?&](?:q|ll|query|center)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i];
  for (const re of patterns) {
    const m = re.exec(url);
    if (m) {
      const lat = Number(m[1]);
      const lng = Number(m[2]);
      if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
    }
  }
  return null;
}

/** 웹 메르카토르(EPSG:3857, 미터) → 위도·경도. 예전 네이버지도 주소가 이 값을 쓴다 */
function fromMercator(x: number, y: number) {
  const lng = (x / 20037508.34) * 180;
  const lat = (Math.atan(Math.exp((y / 20037508.34) * Math.PI)) * 360) / Math.PI - 90;
  return { lat, lng };
}

/** 네이버지도 주소에서 좌표를 찾는다(lng=…&lat=… · c=경도,위도 · c=미터좌표). 없으면 null */
export function coordsFromNaverMapUrl(url: string): { lat: number; lng: number } | null {
  const ll = /[?&]lng=(-?\d+\.\d+)[^#]*?[?&]lat=(-?\d+\.\d+)/.exec(url) ?? null;
  if (ll) return { lat: Number(ll[2]), lng: Number(ll[1]) };
  const latFirst = /[?&]lat=(-?\d+\.\d+)[^#]*?[?&]lng=(-?\d+\.\d+)/.exec(url);
  if (latFirst) return { lat: Number(latFirst[1]), lng: Number(latFirst[2]) };
  const c = /[?&]c=(-?\d+(?:\.\d+)?)(?:,|%2C)(-?\d+(?:\.\d+)?)/i.exec(url);
  if (c) {
    const a = Number(c[1]);
    const b = Number(c[2]);
    if (Math.abs(a) <= 180 && Math.abs(b) <= 90 && !(a === 15 && b === 0)) return { lat: b, lng: a };
    if (Math.abs(a) > 1000 && Math.abs(b) > 1000) return fromMercator(a, b);
  }
  return null;
}

/** 지도 링크 종류에 맞춰 좌표를 찾는다 */
export function coordsFromMapUrl(url: string): { lat: number; lng: number } | null {
  return /naver\.(com|me)/.test(url) ? coordsFromNaverMapUrl(url) : coordsFromGoogleMapsUrl(url);
}

/** 쿠팡 파트너스 링크인지(쿠팡은 정해진 대가성 문구를 게시물 첫머리에 요구한다) */
export function isCoupangUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    return /(^|\.)(coupang\.com|coupa\.ng)$/.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

/**
 * 회원이 넣는 링크 검사: 제휴(수수료) 링크와 목적지를 숨기는 단축 주소를 골라낸다.
 * 정상 링크를 막지 않도록 "확실한 표시"만 본다 — 제휴 전용 주소(도메인)이거나, 쇼핑몰 주소에 제휴 표시 값이 붙은 경우.
 * 네이버 공유(naver.me)·쇼핑몰 기획전·일반 상품 주소는 그대로 통과한다.
 * 걸리면 사람에게 보여 줄 까닭을, 아니면 null.
 */
export function linkProblem(url: string | null | undefined): string | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const on = (domain: string) => host === domain || host.endsWith(`.${domain}`);
  const has = (...names: string[]) => names.some((n) => u.searchParams.has(n));
  const AFFILIATE = "제휴(수수료) 링크는 넣을 수 없어요. 쇼핑몰에서 상품 주소를 그대로 복사해 넣어 주세요";

  // 쿠팡 파트너스: 전용 주소(link.coupang.com/a/…, coupa.ng) 또는 파트너스 표시 값(lptag·subId·traceid)
  if (host === "link.coupang.com" || on("coupa.ng")) return AFFILIATE;
  if (on("coupang.com") && has("lptag", "subId", "subid", "traceid")) return AFFILIATE;
  // 알리익스프레스 어필리에이트: s.click 주소 또는 aff_ 값
  if (host === "s.click.aliexpress.com") return AFFILIATE;
  if (on("aliexpress.com") && [...u.searchParams.keys()].some((k) => k.startsWith("aff_"))) return AFFILIATE;
  // 아마존 어소시에이트: amzn.to 단축 주소 또는 tag 값
  if (on("amzn.to")) return AFFILIATE;
  if (/(^|\.)amazon\.[a-z.]+$/.test(host) && has("tag")) return AFFILIATE;
  // 국내 제휴 마케팅 네트워크(링크프라이스·텐핑·애드픽 등)의 클릭 주소
  if (["linkprice.com", "tenping.kr", "adpick.co.kr", "dable.io"].some(on)) return AFFILIATE;

  // 목적지를 숨기는 단축 주소: 원래 주소를 넣어 달라고 한다(네이버 공유 naver.me는 정상 공유라 통과)
  if (["bit.ly", "tinyurl.com", "han.gl", "vo.la", "url.kr", "t.ly", "rb.gy", "cutt.ly", "is.gd", "shorturl.at", "buly.kr", "c11.kr"].some(on)) {
    return "줄인 주소(단축 URL)는 어디로 가는지 알 수 없어서 넣을 수 없어요. 원래 주소를 넣어 주세요";
  }
  return null;
}

/** 목록용 작은 사진 경로. "posts/abc.webp" → "thumbs/abc.webp" */
export function thumbPathOf(path: string): string {
  // 회원이 올린 일정 사진(members/회원 id/…)은 브라우저에서 이미 줄여 올려 작은 사진이 따로 없다
  if (path.startsWith("members/")) return path;
  const base = path.split("/").pop() ?? path;
  return `thumbs/${base.replace(/\.[a-z0-9]+$/i, "")}.webp`;
}

// ───────── 일정 ─────────

/**
 * 일정 종류. 크게 행사·판매·기타로 나눈다(생일카페·팝업·콜라보카페·전시·공연은 모두 행사, 발매·예약 판매는 모두 판매).
 * DB 값은 판매가 release다(예전 preorder도 판매로 보인다).
 * 예전 세부 값은 DB enum에 남아 있어 이름표만 행사로 둔다. 고를 수 있는 값은 SCHEDULE_KINDS뿐이다.
 */
export const SCHEDULE_KIND_LABEL = {
  event: "행사",
  release: "판매",
  preorder: "판매",
  anime_movie: "애니",
  anime_tv: "애니",
  other: "기타",
  birthday_cafe: "행사",
  popup: "행사",
  collab_cafe: "행사",
  exhibition: "행사",
  concert: "행사",
} as const;
export type ScheduleKind = keyof typeof SCHEDULE_KIND_LABEL;
/** 고르는 칸에 나오는 종류. 애니는 anime_movie로 고른 뒤 극장판/TV·OTT를 한 번 더 고른다 */
export const SCHEDULE_KINDS: ScheduleKind[] = ["event", "release", "anime_movie", "other"];
/** 저장할 수 있는 종류(고르는 칸 + TV·OTT 애니) */
export const SAVABLE_SCHEDULE_KINDS: ScheduleKind[] = [...SCHEDULE_KINDS, "anime_tv"];
/** 애니 일정인지(극장판 개봉·TV·OTT 방영) */
export const isAnimeKind = (kind: string | null | undefined): kind is "anime_movie" | "anime_tv" => kind === "anime_movie" || kind === "anime_tv";
/** 애니 세부 종류 이름 */
export const ANIME_FORMAT_LABEL = { anime_movie: "극장판", anime_tv: "TV·OTT" } as const;
const LEGACY_EVENT_KINDS = new Set<string>(["birthday_cafe", "popup", "collab_cafe", "exhibition", "concert"]);
/** 예전 세부 종류를 지금 고를 수 있는 큰 종류로 */
export function scheduleKindGroup(kind: ScheduleKind): ScheduleKind {
  return LEGACY_EVENT_KINDS.has(kind) ? "event" : kind === "preorder" ? "release" : kind === "anime_tv" ? "anime_movie" : kind;
}

const dayMs = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** "2026-12-15" + n일 */
export function addDays(date: string, n: number): string {
  return isoDay(dayMs(date) + n * 86400000);
}

/** 오늘(서울 날짜)이 속한 주의 월요일~일요일 */
export function weekOf(today: string): { start: string; end: string } {
  const dow = new Date(dayMs(today)).getUTCDay(); // 0=일
  const start = addDays(today, dow === 0 ? -6 : 1 - dow);
  return { start, end: addDays(start, 6) };
}

/**
 * 종료일 없이 판매 시작일만 있는 판매 일정은 시작일 뒤에도 이만큼 '진행 중'으로 둔다.
 * 발매 시각이 지나도 한동안은 살 수 있어서, 다음 날 바로 '끝난 일정'이 되면 목록·작품 칩 개수에서 빠져 버렸다.
 */
export const RELEASE_OPEN_DAYS = 7;

/** 종료일 없는 발매 일정인가 */
const isOpenRelease = (kind: string | null | undefined, endsOn: string | null) => (kind === "release" || kind === "preorder") && !endsOn;

/**
 * 상영·종영일을 모르는 애니(개봉·첫 방송만 아는 것)는 이만큼 '상영 중·방영 중'으로 둔다.
 * 극장판은 보통 몇 주 걸리고 TV 애니는 한 분기라, 목록에서 바로 사라지지 않게 4주로 잡았다.
 */
export const ANIME_OPEN_DAYS = 28;
const isOpenAnime = (kind: string | null | undefined, endsOn: string | null) => isAnimeKind(kind) && !endsOn;

/** "2027-03-01" → 그달 마지막 날 "2027-03-31" */
export function endOfMonth(date: string): string {
  return isoDay(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)), 0));
}

/**
 * 날짜가 월까지만 정해진 판매 일정(month_only)의 이름: "2027년 3월". starts_on은 그달 1일이다.
 * 이런 일정은 D-day·10분 전 알림·아침 브리핑이 없고, 그달이 지나도 날짜가 정해질 때까지 "판매일 미정"으로 남는다.
 */
export function monthName(startsOn: string): string {
  return `${startsOn.slice(0, 4)}년 ${Number(startsOn.slice(5, 7))}월`;
}

/**
 * 연도까지만 정해진 판매 일정("2027년 판매 예정"): month_only이면서 1월 1일 ~ 12월 31일로 저장한다.
 */
export function isYearOnly(startsOn: string, endsOn: string | null, monthOnly?: boolean): boolean {
  return !!monthOnly && !!endsOn && startsOn.slice(5) === "01-01" && endsOn === `${startsOn.slice(0, 4)}-12-31`;
}

/**
 * 발매 시기가 아예 정해지지 않은 판매 일정("발매 시기 미정"): 연도만 정해진 일정과 같은 모양으로 9999년에 둔다.
 * 날짜 있는 일정들 뒤로 정렬되고, 끝난 일정으로 치지 않으며, 날짜가 정해지면 '날짜가 정해졌어요' 알림이 간다.
 */
export const UNDATED_YEAR = "9999";
export const UNDATED_STARTS_ON = `${UNDATED_YEAR}-01-01`;
export const UNDATED_ENDS_ON = `${UNDATED_YEAR}-12-31`;
export function isUndated(startsOn: string, monthOnly?: boolean): boolean {
  return !!monthOnly && startsOn.startsWith(UNDATED_YEAR);
}

/** 일정의 마지막 날(하루짜리는 시작일, 종료일 없는 발매는 발매일 + 7일, 월까지만 정해진 일정은 그달 마지막 날, 연도만 정해진 일정은 그해 마지막 날) */
export function scheduleLastDay(startsOn: string, endsOn: string | null, kind?: string | null, monthOnly?: boolean): string {
  if (monthOnly) return endsOn ?? endOfMonth(startsOn);
  if (isOpenRelease(kind, endsOn)) return addDays(startsOn, RELEASE_OPEN_DAYS);
  if (isOpenAnime(kind, endsOn)) return addDays(startsOn, ANIME_OPEN_DAYS);
  return endsOn ?? startsOn;
}

/** 일정이 [from, to] 기간과 하루라도 겹치는가 */
export function overlaps(startsOn: string, endsOn: string | null, from: string, to: string, kind?: string | null, monthOnly?: boolean): boolean {
  return startsOn <= to && scheduleLastDay(startsOn, endsOn, kind, monthOnly) >= from;
}

/**
 * 일정 상태 표시. 하루짜리 일정은 그날만 "오늘".
 * 판매 일정은 시작일 기준으로 "판매 D-n" → "오늘 판매 시작" → "판매 중"(마감이 있으면 화면 배지는 "마감 D-n").
 * 끝나는 날은 판매 마감일, 마감일이 없으면 시작일 + 7일(그 뒤는 "판매 시작함").
 */
export function scheduleStatus(startsOn: string, endsOn: string | null, today: string, kind?: string | null, monthOnly?: boolean): PeriodStatus {
  // 월까지만 정해진 판매: 그달 전 "3월 판매 예정"(해가 다르면 "2027년 3월 예정"), 그달 안 "이번 달 판매 예정",
  // 그달이 지나면 "판매일 미정". 날짜가 정해질 때까지 끝난 일정으로 치지 않는다(연기됐을 수 있다)
  // 종류마다 말: 판매 "3월 판매 예정·판매일 미정", 극장판 "개봉", TV "방영", 행사·기타는 "3월 예정·날짜 미정"
  if (monthOnly) {
    const verb = kind === "release" || kind === "preorder" ? "판매" : kind === "anime_movie" ? "개봉" : kind === "anime_tv" ? "방영" : "";
    const soon = (when: string) => ({ label: `${when} ${verb ? `${verb} ` : ""}예정`, state: "upcoming" as const });
    const passed = { label: verb ? `${verb}일 미정` : "날짜 미정", state: "upcoming" as const };
    if (isUndated(startsOn, monthOnly)) return { label: `${verb === "판매" ? "발매" : verb}${verb ? " " : ""}시기 미정`, state: "upcoming" };
    if (isYearOnly(startsOn, endsOn, monthOnly)) {
      const y = startsOn.slice(0, 4);
      const now = today.slice(0, 4);
      if (y > now) return soon(`${y}년`);
      if (y === now) return soon("올해");
      return passed;
    }
    const month = startsOn.slice(0, 7);
    const now = today.slice(0, 7);
    if (month > now) return month.slice(0, 4) === now.slice(0, 4) ? soon(`${Number(month.slice(5, 7))}월`) : { label: `${monthName(startsOn)} 예정`, state: "upcoming" };
    if (month === now) return soon("이번 달");
    return passed;
  }
  // 애니: 극장판 "개봉 D-n" → "오늘 개봉" → "상영 중" → "상영 종료"(종료일을 모르면 4주 뒤 "개봉함")
  //       TV·OTT "방영 D-n" → "오늘 첫 방송" → "방영 중" → "종영"(종영일을 모르면 4주 뒤 "방영 시작함")
  if (isAnimeKind(kind)) {
    const movie = kind === "anime_movie";
    const status = periodStatus(startsOn, scheduleLastDay(startsOn, endsOn, kind), today)!;
    if (status.state === "ended") return { label: endsOn ? (movie ? "상영 종료" : "종영") : movie ? "개봉함" : "방영 시작함", state: "ended" };
    const diff = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${startsOn}T00:00:00Z`)) / 86400000);
    if (diff < 0) return { label: `${movie ? "개봉" : "방영"} D-${-diff}`, state: "upcoming" };
    if (diff === 0) return { label: movie ? "오늘 개봉" : "오늘 첫 방송", state: "ongoing" };
    return { label: movie ? "상영 중" : "방영 중", state: "ongoing" };
  }
  if (kind === "release" || kind === "preorder") {
    const status = periodStatus(startsOn, scheduleLastDay(startsOn, endsOn, kind), today)!;
    // 마감일 없는 판매는 7일이 지나도 판매가 끝난 게 아니라 새 소식이 아닐 뿐이라 "종료" 대신 "판매 시작함"
    if (status.state === "ended") return isOpenRelease(kind, endsOn) ? { label: "판매 시작함", state: "ended" } : status;
    const diff = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${startsOn}T00:00:00Z`)) / 86400000);
    if (diff < 0) return { label: `판매 D-${-diff}`, state: "upcoming" };
    // 판매 중: 시작한 뒤로 지난 날(D+n)은 끝났다는 뜻으로 읽히기 쉬워 쓰지 않는다. 마감이 있으면 화면이 "마감 D-n"으로 보여 준다
    return { label: diff === 0 ? "오늘 판매 시작" : "판매 중", state: "ongoing" };
  }
  const status = periodStatus(startsOn, scheduleLastDay(startsOn, endsOn), today)!;
  if (status.state === "ongoing" && !endsOn) return { label: "오늘", state: "ongoing" };
  return status;
}

/** 월까지만 정해진 일정의 달: 올해면 "3월", 다른 해면 "2027년 3월" */
function monthOf(startsOn: string, year?: string | null): string {
  return !year || startsOn.slice(0, 4) === year ? `${Number(startsOn.slice(5, 7))}월` : monthName(startsOn);
}

/** 기간 끝: 시작과 같은 해면 연도를 다시 쓰지 않고, 해가 바뀌면 붙인다("12월 18일 ~ 2027년 1월 12일") */
function periodEnd(startsOn: string, endsOn: string, year?: string | null): string {
  const startYear = startsOn.slice(0, 4);
  const endYear = endsOn.slice(0, 4);
  return formatDay(endsOn, endYear !== startYear || (!!year && endYear !== year && startYear !== year)) ?? endsOn;
}

/**
 * "12월 17일 ~ 2월 15일", 하루짜리는 "12월 17일", 월까지만 정해진 일정은 "3월 중".
 * 올해가 아닌 날짜에는 연도를 붙인다("2025년 12월 1일 ~ 12월 20일", "12월 18일 ~ 2027년 1월 12일")
 */
export function formatPeriod(startsOn: string, endsOn: string | null, monthOnly?: boolean, year?: string | null): string {
  if (isUndated(startsOn, monthOnly)) return "시기 미정";
  if (monthOnly) return isYearOnly(startsOn, endsOn, true) ? `${startsOn.slice(0, 4)}년 중` : `${monthOf(startsOn, year)} 중`;
  const a = formatDate(startsOn, year);
  if (!endsOn || endsOn === startsOn) return a;
  return `${a} ~ ${periodEnd(startsOn, endsOn, year)}`;
}

/**
 * 기간 + 시작 시각. 시각은 첫날에 붙인다(끝나는 날 시각처럼 보이지 않게).
 * "12월 19일 10:00 ~ 1월 17일", 하루짜리는 "12월 19일 10:00"
 */
export function formatPeriodTime(startsOn: string, endsOn: string | null, startsAt: string | null, monthOnly?: boolean, year?: string | null): string {
  if (isUndated(startsOn, monthOnly)) return "시기 미정";
  if (monthOnly) return `${isYearOnly(startsOn, endsOn, true) ? `${startsOn.slice(0, 4)}년` : monthOf(startsOn, year)} 중 · 날짜 미정`;
  const time = startsAt ? startsAt.slice(0, 5) : null;
  const a = formatDate(startsOn, year);
  const first = time ? `${a} ${time}` : a;
  if (!endsOn || endsOn === startsOn) return first;
  return `${first} ~ ${periodEnd(startsOn, endsOn, year)}`;
}

/** 일정 정렬: 진행 중(끝나는 날이 가까운 순) → 곧 시작(시작이 가까운 순) → 지난 일정(최근 순) */
export function compareSchedules(
  a: { startsOn: string; endsOn: string | null; kind?: string | null; monthOnly?: boolean },
  b: { startsOn: string; endsOn: string | null; kind?: string | null; monthOnly?: boolean },
  today: string,
): number {
  const rank = (s: typeof a) => {
    const st = scheduleStatus(s.startsOn, s.endsOn, today, s.kind, s.monthOnly).state;
    return st === "ongoing" ? 0 : st === "upcoming" ? 1 : 2;
  };
  const ra = rank(a);
  const rb = rank(b);
  if (ra !== rb) return ra - rb;
  if (ra === 0) return scheduleLastDay(a.startsOn, a.endsOn, a.kind, a.monthOnly).localeCompare(scheduleLastDay(b.startsOn, b.endsOn, b.kind, b.monthOnly));
  if (ra === 1) return a.startsOn.localeCompare(b.startsOn);
  return scheduleLastDay(b.startsOn, b.endsOn, b.kind, b.monthOnly).localeCompare(scheduleLastDay(a.startsOn, a.endsOn, a.kind, a.monthOnly));
}

// ───────── 지역 ─────────
// 장소 주소에서 거르기용 지역 이름을 만든다. 서울은 구까지("서울 마포구"), 광역시·특별자치시는 시("부산", "세종"),
// 도는 시·군("수원시", "가평군", 제주는 "제주"). 해외는 나라 이름("일본"). 알 수 없으면 null.
const METRO: Record<string, string> = {
  부산: "부산", 부산광역시: "부산", 대구: "대구", 대구광역시: "대구", 인천: "인천", 인천광역시: "인천",
  광주: "광주", 광주광역시: "광주", 대전: "대전", 대전광역시: "대전", 울산: "울산", 울산광역시: "울산",
  세종: "세종", 세종시: "세종", 세종특별자치시: "세종",
};
const PROVINCE = /^(경기|경기도|강원|강원도|강원특별자치도|충북|충청북도|충남|충청남도|전북|전라북도|전북특별자치도|전남|전라남도|경북|경상북도|경남|경상남도)$/;
const JEJU = /^(제주|제주도|제주특별자치도)$/;

export function regionOf(address: string | null | undefined, country: string | null | undefined): string | null {
  if (country && country !== "KR") {
    try {
      return new Intl.DisplayNames(["ko"], { type: "region" }).of(country) ?? country;
    } catch {
      return country;
    }
  }
  const [first, second] = (address ?? "").trim().split(/\s+/);
  if (!first) return null;
  if (/^서울/.test(first)) return second && /구$/.test(second) ? `서울 ${second}` : "서울";
  if (METRO[first]) return METRO[first];
  if (JEJU.test(first)) return "제주";
  if (PROVINCE.test(first)) return second && /[시군]$/.test(second) ? second : null;
  return null;
}
