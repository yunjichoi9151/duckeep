// 무엇을 누구에게 알릴지 정하고 보낸다(서버 전용). /api/push/run이 Supabase 예약 작업에 불려서 실행한다.
//   briefing(매일 9시): 오늘의 일정을 한 통으로 묶는다
//     - 하루짜리 일정: 오늘 열리면
//     - 기간이 긴 일정: 저장한 일정은 오픈 날·마감 3일 전·마감 날, 관심 작품이기만 하면 오픈 날만
//     - 밤사이(22시~) 새로 공개된 관심 작품 일정도 "새 일정"으로 같이 넣는다
//   soon(5분마다): 시작 시각이 있는 하루짜리·발매·예약 판매 일정이 10~15분 뒤에 시작하면 일정마다 한 통(티켓팅·선착순). 밤(22시~9시)에는 저장하며 "알림 받기"를 고른 일정만(lib/night-alert.ts)
//   fresh(5분마다) 안에서 먼저: 날짜 미정이던 일정의 날짜가 정해지면(schedule_date_set) 그 일정을 저장한 회원에게 일정마다 한 통. 밤에는 아침까지 미룬다
//   fresh(5분마다): 관심 작품에 새 일정이 공개되면 회원별로 묶어 한 통. 보낸 뒤 30분은 쉬고 쌓인 것을 다음에 묶는다.
//     밤 10시~아침 9시 5분에는 보내지 않는다(아침 브리핑이 대신 알린다)
// 받는 사람: 회원 중 그 일정을 저장했거나, 일정의 태그(작품이면 작품, 캐릭터면 캐릭터·속한 작품)를 관심 작품으로 고른 사람.
// 보낸 알림은 알림함(notifications)에도 남는다(기기 알림을 켜지 않았어도). 같은 알림은 push_log로 한 번만 보낸다(예약 작업이 겹치거나 다시 불려도). 새 일정은 일정마다 new:<id>로 남긴다.
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPush, type PushTarget } from "@/lib/push";
import type { PushPayload } from "@/lib/push-config";
import { addDays, formatPeriodTime } from "@duckeep/shared";
import { nightAlertTime } from "@/lib/night-alert";
import type { NoteKind, NoteLine } from "@/lib/notification-lines";

type Row = {
  id: number;
  published_at: string | null;
  title: string;
  starts_on: string;
  ends_on: string | null;
  starts_at: string | null;
  kind: string;
  places: { country: string | null } | null;
  schedule_tags: { tags: { name: string; work: { name: string } | null } | null }[];
};

type Item = {
  id: number;
  title: string;
  label: string;
  /** 알림함 줄에 쓰는 시각·배지 */
  time?: string | null;
  badge?: string | null;
  sortKey: string;
  names: string[];
  /** 저장한 사람에게만 보낸다(관심 작품만으로는 받지 않음) */
  savedOnly?: boolean;
};

type Prefs = { briefing: boolean; soon: boolean; fresh: boolean };

const COLUMNS = "id, published_at, title, starts_on, ends_on, starts_at, kind, places(country), schedule_tags(tags(name, work:work_id(name)))";

/** 공개된 일정(비밀 키로 읽으므로 공개 조건을 직접 건다) */
function baseQuery() {
  return createAdminClient()
    .from("schedules")
    .select(COLUMNS)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString());
}

/** 지금 서울 날짜("2026-12-16")와 하루 중 분(0~1439) */
export function seoulNow(now = new Date()): { today: string; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return { today: `${get("year")}-${get("month")}-${get("day")}`, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const shortTime = (t: string) => t.slice(0, 5);
const tagNames = (r: Row) =>
  r.schedule_tags.flatMap((st) => (st.tags ? [st.tags.name, ...(st.tags.work ? [st.tags.work.name] : [])] : []));
/** 하루짜리인지(끝나는 날이 없거나 시작일과 같다) */
const isOneDay = (r: Row) => !r.ends_on || r.ends_on === r.starts_on;
/** 시작 시각에 맞춰야 하는 일정: 하루짜리, 또는 발매·예약 판매(판매 기간이 있어도 여는 시각이 중요하다) */
// 시각이 중요한 일정: 하루짜리, 판매(판매 기간이 있어도 여는 시각), TV·OTT 애니 첫 방송(종영일이 있어도 첫 방송 시각).
// 극장판 개봉은 시각을 받지 않아서 10분 전 알림이 없다
const isTimed = (r: Row) => isOneDay(r) || r.kind === "release" || r.kind === "preorder" || r.kind === "anime_tv";
/** 해외 일정의 시각은 현지 시각이라 10분 전 알림에서 뺀다(국내·온라인만) */
const isDomestic = (r: Row) => !r.places?.country || r.places.country === "KR";

type Audience = {
  /** 회원별 기기(알림함만 받는 회원은 빈 목록) */
  devices: Map<string, PushTarget[]>;
  favorites: Map<string, Set<string>>;
  saved: Map<string, Set<number>>;
  /** 저장할 때 밤 알림 받기를 고른 일정 */
  nightSaved: Map<string, Set<number>>;
  settings: Map<string, Prefs>;
};

/** 알림 받을 회원(기기 알림을 켰거나 관심 작품·저장한 일정이 있는 회원)과 그 회원의 최애·저장한 일정 */
async function loadAudience(): Promise<Audience> {
  const admin = createAdminClient();
  const { data: subs } = await admin.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth");
  const devices = new Map<string, PushTarget[]>();
  for (const s of subs ?? []) {
    const list = devices.get(s.user_id) ?? [];
    list.push({ id: s.id, endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth });
    devices.set(s.user_id, list);
  }
  // 알림함에는 기기에서 알림을 켜지 않은 회원도 받는다: 관심 작품이나 저장한 일정이 있는 회원 모두
  const { data: savers } = await admin.from("member_saves").select("user_id").in("kind", ["tag", "schedule"]);
  for (const s of savers ?? []) if (!devices.has(s.user_id)) devices.set(s.user_id, []);
  const users = [...devices.keys()];
  const favorites = new Map<string, Set<string>>();
  const saved = new Map<string, Set<number>>();
  const nightSaved = new Map<string, Set<number>>();
  const settings = new Map<string, Prefs>();
  if (users.length === 0) return { devices, favorites, saved, nightSaved, settings };

  const [{ data: saves }, { data: prefs }] = await Promise.all([
    admin.from("member_saves").select("user_id, kind, ref, payload").in("user_id", users).in("kind", ["tag", "schedule"]),
    admin.from("notification_settings").select("user_id, briefing, soon, fresh").in("user_id", users),
  ]);
  for (const s of saves ?? []) {
    if (s.kind === "tag") {
      const set = favorites.get(s.user_id) ?? new Set<string>();
      set.add(s.ref);
      favorites.set(s.user_id, set);
    } else {
      const set = saved.get(s.user_id) ?? new Set<number>();
      set.add(Number(s.ref));
      saved.set(s.user_id, set);
      const p = s.payload as { nightAlert?: unknown } | null;
      if (p && typeof p === "object" && p.nightAlert === true) {
        const night = nightSaved.get(s.user_id) ?? new Set<number>();
        night.add(Number(s.ref));
        nightSaved.set(s.user_id, night);
      }
    }
  }
  for (const p of prefs ?? []) settings.set(p.user_id, { briefing: p.briefing, soon: p.soon, fresh: p.fresh });
  return { devices, favorites, saved, nightSaved, settings };
}

function wants(a: Audience, userId: string, item: Item): boolean {
  if (a.saved.get(userId)?.has(item.id)) return true;
  if (item.savedOnly) return false;
  return favoriteNames(a, userId, item).length > 0;
}

/** 그 일정에서 이 회원의 관심 작품과 겹치는 이름 */
function favoriteNames(a: Audience, userId: string, item: Pick<Item, "names">): string[] {
  const fav = a.favorites.get(userId);
  return fav ? [...new Set(item.names.filter((n) => fav.has(n)))] : [];
}

/** 알림함에 남기고(종류·일정 줄 함께), 켜 둔 기기가 있으면 푸시도 보낸다. 보낸 기기 수를 돌려준다 */
async function deliver(userId: string, targets: PushTarget[], payload: PushPayload, kind: NoteKind, noteLines: NoteLine[]): Promise<number> {
  await createAdminClient()
    .from("notifications")
    .insert({
      user_id: userId,
      title: payload.title.slice(0, 100),
      body: payload.body.slice(0, 1000),
      url: payload.url ?? "/",
      kind,
      lines: noteLines.slice(0, 30),
    });
  return targets.length ? sendPush(targets, payload) : 0;
}

const pref = (a: Audience, userId: string, key: keyof Prefs) => a.settings.get(userId)?.[key] !== false;

/** 알림함 한 줄: 이 회원이 왜 받는지(저장했는지, 어느 관심 작품인지)까지 담는다 */
function noteLine(a: Audience, userId: string, item: Item, badge?: string): NoteLine {
  const saved = !!a.saved.get(userId)?.has(item.id);
  return {
    id: item.id,
    time: item.time ?? null,
    badge: badge ?? item.badge ?? null,
    title: item.title,
    saved,
    works: saved ? [] : favoriteNames(a, userId, item),
  };
}

/** 새 일정을 찾는 범위: 최근 하루 반 사이에 공개됐고 아직 끝나지 않은 일정 */
const FRESH_WINDOW_MS = 36 * 60 * 60 * 1000;
/** 새 일정 알림을 보낸 뒤 쉬는 시간 */
const FRESH_COOLDOWN_MS = 30 * 60 * 1000;

async function loadFresh(now: Date, today: string): Promise<Item[]> {
  const { data } = await baseQuery()
    .gte("published_at", new Date(now.getTime() - FRESH_WINDOW_MS).toISOString())
    .or(`ends_on.gte.${today},and(ends_on.is.null,starts_on.gte.${today})`);
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: r.id,
    title: r.title,
    label: r.title,
    sortKey: r.published_at ?? "",
    names: tagNames(r),
  }));
}

/** 이 회원에게 아직 알리지 않은 새 일정만 남긴다 */
async function unsentFresh(userIds: string[], items: Item[]): Promise<Map<string, Item[]>> {
  const out = new Map<string, Item[]>();
  if (userIds.length === 0 || items.length === 0) return out;
  const { data } = await createAdminClient()
    .from("push_log")
    .select("user_id, key")
    .in("user_id", userIds)
    .in("key", items.map((i) => `new:${i.id}`));
  const sent = new Set((data ?? []).map((r) => `${r.user_id}|${r.key}`));
  for (const u of userIds) {
    const left = items.filter((i) => !sent.has(`${u}|new:${i.id}`));
    if (left.length) out.set(u, left);
  }
  return out;
}

async function markFresh(userId: string, items: Item[], extraKey?: string): Promise<void> {
  const rows = items.map((i) => ({ user_id: userId, key: `new:${i.id}` }));
  if (extraKey) rows.push({ user_id: userId, key: extraKey });
  await createAdminClient().from("push_log").upsert(rows, { onConflict: "user_id,key", ignoreDuplicates: true });
}

/** 줄 목록: 3개까지, 나머지는 "외 n개" */
// 알림 한 줄: "시각 [배지] 제목". 배지는 그날 무슨 일인지(일정 종류마다 말이 다르다), 시각은 시작하는 날에만 붙인다.
// 알림함은 [배지]를 칩으로 그리고, 기기 알림에는 글자 그대로 보인다.
type Moment = "start" | "end" | "d3";
const BADGE: Record<string, Record<Moment, string>> = {
  event: { start: "오픈", end: "마지막 날", d3: "마감 D-3" },
  release: { start: "판매 시작", end: "판매 마감", d3: "판매 마감 D-3" },
  preorder: { start: "판매 시작", end: "판매 마감", d3: "판매 마감 D-3" },
  anime_movie: { start: "오늘 개봉", end: "상영 마지막 날", d3: "상영 종료 D-3" },
  anime_tv: { start: "첫 방송", end: "마지막 방송", d3: "종영 D-3" },
};
function partsOf(r: Pick<Row, "kind" | "title" | "starts_at" | "starts_on" | "ends_on">, moment: Moment): { time: string | null; badge: string } {
  const words = BADGE[r.kind] ?? BADGE.event;
  // 하루짜리 행사는 "오픈" 대신 "오늘"
  const badge = moment === "start" && (r.kind === "event" || r.kind === "other") && isOneDay(r as Row) ? "오늘" : words[moment];
  const time = moment === "start" && r.starts_at ? shortTime(r.starts_at) : null;
  return { time, badge };
}
function lineOf(r: Pick<Row, "kind" | "title" | "starts_at" | "starts_on" | "ends_on">, moment: Moment): string {
  const { time, badge } = partsOf(r, moment);
  return `${time ? `${time} ` : ""}[${badge}] ${r.title}`;
}

function lines(list: string[]): string[] {
  const shown = list.slice(0, 3).map((l) => (/^(\d{2}:\d{2} )?\[/.test(l) ? l : `· ${l}`));
  if (list.length > 3) shown.push(`외 ${list.length - 3}개`);
  return shown;
}

/** 처음 보내는 알림만 남긴다(이미 보낸 key는 빠진다) */
async function claim(userIds: string[], key: (userId: string) => string): Promise<Set<string>> {
  if (userIds.length === 0) return new Set();
  const { data } = await createAdminClient()
    .from("push_log")
    .upsert(
      userIds.map((u) => ({ user_id: u, key: key(u) })),
      { onConflict: "user_id,key", ignoreDuplicates: true },
    )
    .select("user_id");
  return new Set((data ?? []).map((r) => r.user_id));
}


/** 아침 브리핑 */
export async function runBriefing(now = new Date()): Promise<{ users: number; devices: number }> {
  const { today } = seoulNow(now);
  const d3 = addDays(today, 3);
  // 날짜가 월까지만 정해진 판매(starts_on이 그달 1일)는 그날 여는 게 아니라서 브리핑에 넣지 않는다
  const { data } = await baseQuery().eq("month_only", false).or(`starts_on.eq.${today},ends_on.eq.${today},ends_on.eq.${d3}`);
  const rows = (data ?? []) as unknown as Row[];
  const items: Item[] = [];
  for (const r of rows) {
    const base = { id: r.id, title: r.title, names: tagNames(r) };
    // 순서: 오늘 시작하는 것(시각 순, 시각 없는 건 뒤) → 오늘 끝나는 것 → 3일 뒤 끝나는 것
    if (r.starts_on === today) {
      items.push({ ...base, ...partsOf(r, "start"), label: lineOf(r, "start"), sortKey: `0${r.starts_at ?? "99"}${r.title}` });
    } else if (!isOneDay(r) && r.ends_on === today) {
      items.push({ ...base, ...partsOf(r, "end"), label: lineOf(r, "end"), sortKey: `1${r.title}`, savedOnly: true });
    } else if (!isOneDay(r) && r.ends_on === d3) {
      items.push({ ...base, ...partsOf(r, "d3"), label: lineOf(r, "d3"), sortKey: `2${r.title}`, savedOnly: true });
    }
  }
  items.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  const freshItems = await loadFresh(now, today);
  if (items.length === 0 && freshItems.length === 0) return { users: 0, devices: 0 };

  const a = await loadAudience();
  const users = [...a.devices.keys()].filter((u) => pref(a, u, "briefing"));
  const freshLeft = await unsentFresh(
    users.filter((u) => pref(a, u, "fresh")),
    freshItems,
  );
  const plan = new Map<string, { today: Item[]; fresh: Item[]; seen: Item[] }>();
  for (const userId of users) {
    const mine = items.filter((i) => wants(a, userId, i));
    // 오늘 일정 목록에 이미 있는 새 일정은 "새 일정"에 또 쓰지 않지만, 알린 것으로는 남긴다
    const seen = (freshLeft.get(userId) ?? []).filter((i) => favoriteNames(a, userId, i).length > 0);
    const fresh = seen.filter((i) => !mine.some((m) => m.id === i.id));
    if (mine.length || fresh.length) plan.set(userId, { today: mine, fresh, seen });
  }
  const claimed = await claim([...plan.keys()], () => `briefing:${today}`);
  let devices = 0;
  for (const [userId, { today: mine, fresh, seen }] of plan) {
    if (!claimed.has(userId)) continue;
    if (seen.length) await markFresh(userId, seen);
    const body = [...lines(mine.map((i) => i.label)), ...lines(fresh.map((i) => `[새 일정] ${i.title}`))];
    const only = mine.length + fresh.length === 1 ? (mine[0] ?? fresh[0]) : null;
    const payload: PushPayload = {
      title: mine.length ? `오늘의 덕질 일정 ${mine.length}개` : `관심 작품 새 일정 ${fresh.length}개`,
      body: body.join("\n"),
      url: only ? `/schedule/${only.id}` : "/schedule",
      tag: `briefing-${today}`,
    };
    const noteLines = [...mine.map((i) => noteLine(a, userId, i)), ...fresh.map((i) => noteLine(a, userId, i, "새 일정"))];
    devices += await deliver(userId, a.devices.get(userId) ?? [], payload, "briefing", noteLines);
  }
  return { users: claimed.size, devices };
}

/**
 * 10분 전 알림. 5분마다 불려서 5~15분 뒤에 시작하는 일정을 알린다.
 * 보통은 10~15분 전 차례에 보내고(push_log로 한 번만), 그 차례가 배포·일시 오류로 빠지면 다음 차례(5~10분 전)에 대신 보낸다.
 */
export async function runSoon(now = new Date()): Promise<{ users: number; devices: number }> {
  const { today, minutes } = seoulNow(now);
  const from = minutes + 5;
  const to = minutes + 15;
  // 자정을 넘는 창(23:45 이후)은 내일 00:00~ 시작하는 일정까지 본다. 자정 발매도 23:50쯤 알린다
  const DAY = 24 * 60;
  const windows: { day: string; from: number; to: number }[] = [];
  if (from < DAY) windows.push({ day: today, from, to: Math.min(to, DAY) });
  if (to > DAY) windows.push({ day: addDays(today, 1), from: Math.max(from - DAY, 0), to: to - DAY });
  const rows: Row[] = [];
  for (const w of windows) {
    let q = baseQuery().eq("starts_on", w.day).not("starts_at", "is", null).gte("starts_at", `${hhmm(w.from)}:00`);
    if (w.to < DAY) q = q.lt("starts_at", `${hhmm(w.to)}:00`);
    const { data } = await q;
    rows.push(...((data ?? []) as unknown as Row[]));
  }
  const items = rows
    .filter((r) => isTimed(r) && isDomestic(r) && r.starts_at)
    .map((r) => ({ id: r.id, day: r.starts_on, kind: r.kind, title: r.title, ...partsOf(r, "start"), label: lineOf(r, "start"), sortKey: r.starts_at!, names: tagNames(r) }));
  if (items.length === 0) return { users: 0, devices: 0 };

  const a = await loadAudience();
  let users = 0;
  let devices = 0;
  for (const item of items) {
    // 알림이 밤(22시~9시)에 울리는 일정은 저장하면서 "알림 받기"를 고른 사람에게만 보낸다(저장 화면에서 묻는 기준과 같게)
    const quiet = nightAlertTime(item.sortKey) !== null;
    const targets = [...a.devices.keys()].filter(
      (u) => pref(a, u, "soon") && (quiet ? !!a.nightSaved.get(u)?.has(item.id) : wants(a, u, item)),
    );
    const fresh = await claim(targets, () => `soon:${item.id}:${item.day}`);
    // 몇 분 뒤인지(다음 차례에 대신 보낼 때는 10분보다 짧다). 5분 단위로 내려 적는다
    const [h, m] = item.sortKey.split(":").map(Number);
    const startMin = h * 60 + m + (item.day === today ? 0 : DAY);
    const left = Math.max(5, Math.floor((startMin - minutes) / 5) * 5);
    for (const userId of fresh) {
      users++;
      devices += await deliver(userId, a.devices.get(userId) ?? [], {
        title:
          item.kind === "release" || item.kind === "preorder"
            ? `${left}분 뒤 판매가 시작돼요`
            : item.kind === "anime_tv"
              ? `${left}분 뒤 첫 방송이에요`
              : `${left}분 뒤 시작해요`,
        body: item.label,
        url: `/schedule/${item.id}`,
        tag: `soon-${item.id}`,
      }, "soon", [noteLine(a, userId, item)]);
    }
  }
  return { users, devices };
}

/** 새 일정 알림. 5분마다 불려서, 최근 공개된 관심 작품 일정 중 아직 안 알린 것을 회원별로 한 통에 묶는다 */
/**
 * 날짜가 정해진 일정 알림: 날짜 미정(월·연도만)이던 일정이 정확한 날짜로 바뀌면(DB 트리거가 schedule_date_set에 남긴다)
 * 그 일정을 저장한 회원에게 일정마다 한 통. 관심 작품만 고른 사람에게는 보내지 않는다(그 일정을 기다린다고 표시한 사람만).
 * 같은 날짜로는 한 번만(push_log date:<id>:<시작일>). 보낸 기록은 지운다.
 */
async function runDateSet(): Promise<{ users: number; devices: number }> {
  const admin = createAdminClient();
  const { data: queue } = await admin.from("schedule_date_set").select("schedule_id").limit(50);
  if (!queue?.length) return { users: 0, devices: 0 };
  const ids = queue.map((q) => q.schedule_id);
  const { data } = await baseQuery().in("id", ids).eq("month_only", false);
  const rows = (data ?? []) as unknown as Row[];
  const a = rows.length ? await loadAudience() : null;
  let users = 0;
  let devices = 0;
  for (const r of rows) {
    const savers = [...(a?.saved.entries() ?? [])].filter(([, set]) => set.has(r.id)).map(([u]) => u);
    const fresh = await claim(savers, () => `date:${r.id}:${r.starts_on}`);
    const when = formatPeriodTime(r.starts_on, r.ends_on, r.starts_at, false, seoulNow().today.slice(0, 4));
    const sale = r.kind === "release" || r.kind === "preorder";
    for (const userId of fresh) {
      users++;
      devices += await deliver(
        userId,
        a!.devices.get(userId) ?? [],
        { title: sale ? "판매일이 정해졌어요" : "날짜가 정해졌어요", body: `${r.title}\n${when}`, url: `/schedule/${r.id}`, tag: `date-${r.id}` },
        "other",
        [{ id: r.id, time: r.starts_at ? shortTime(r.starts_at) : null, badge: "날짜 확정", title: r.title, saved: true, works: [] }],
      );
    }
  }
  // 알린 것(또는 더는 날짜 미정에서 바뀐 게 아닌 것)은 지운다
  await admin.from("schedule_date_set").delete().in("schedule_id", ids);
  return { users, devices };
}

export async function runFresh(now = new Date()): Promise<{ users: number; devices: number }> {
  const { today, minutes } = seoulNow(now);
  // 밤 10시~아침 9시 5분은 쉰다. 9시 브리핑이 밤사이 일정을 먼저 묶어 보내게 5분 늦게 시작한다
  if (minutes >= 22 * 60 || minutes < 9 * 60 + 5) return { users: 0, devices: 0 };
  const dated = await runDateSet();
  const items = await loadFresh(now, today);
  if (items.length === 0) return dated;

  const a = await loadAudience();
  const candidates = [...a.devices.keys()].filter((u) => pref(a, u, "fresh") && a.favorites.get(u)?.size);
  const left = await unsentFresh(candidates, items);
  if (left.size === 0) return dated;

  // 30분 안에 새 일정 알림을 받은 사람은 이번엔 건너뛴다(쌓였다가 다음에 한 통으로)
  const { data: recent } = await createAdminClient()
    .from("push_log")
    .select("user_id")
    .in("user_id", [...left.keys()])
    .like("key", "fresh:%")
    .gte("sent_at", new Date(now.getTime() - FRESH_COOLDOWN_MS).toISOString());
  const resting = new Set((recent ?? []).map((r) => r.user_id));

  let users = dated.users;
  let devices = dated.devices;
  for (const [userId, list] of left) {
    if (resting.has(userId)) continue;
    const mine = list.filter((i) => favoriteNames(a, userId, i).length > 0).sort((x, y) => y.sortKey.localeCompare(x.sortKey));
    if (mine.length === 0) continue;
    await markFresh(userId, mine, `fresh:${now.toISOString()}`);
    const works = [...new Set(mine.flatMap((i) => favoriteNames(a, userId, i)))];
    users++;
    devices += await deliver(userId, a.devices.get(userId) ?? [], {
      title: works.length === 1 ? `${works[0]} 새 일정${mine.length > 1 ? ` ${mine.length}개` : ""}` : `관심 작품 새 일정 ${mine.length}개`,
      body: lines(mine.map((i) => i.title)).join("\n"),
      url: mine.length === 1 ? `/schedule/${mine[0].id}` : "/schedule",
      tag: `fresh-${now.getTime()}`,
    }, "fresh", mine.map((i) => noteLine(a, userId, i, "새 일정")));
  }
  return { users, devices };
}

/**
 * 반응 알림(매일 20시): 지난 하루 동안 내 공개 글에 다른 회원이 보낸 저장·좋아요(= 새 깃털)를 회원마다 한 통으로 묶어 알림함에 남긴다.
 * 기기 알림은 보내지 않는다(급한 소식이 아니라서. 알림함 종 점으로만 알린다). 같은 날 두 번 남기지 않는다(push_log reaction:날짜).
 */
export async function runReactions(now = new Date()): Promise<{ users: number }> {
  const { today } = seoulNow(now);
  const since = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const admin = createAdminClient();
  const [{ data: saves }, { data: likes }] = await Promise.all([
    admin.from("member_saves").select("user_id, ref").eq("kind", "schedule").gte("created_at", since).limit(5000),
    admin.from("likes").select("user_id, target_id").eq("target_kind", "brag").gte("created_at", since).limit(5000),
  ]);
  const scheduleIds = [...new Set((saves ?? []).map((s) => Number(s.ref)).filter((n) => Number.isInteger(n) && n > 0))];
  const bragIds = [...new Set((likes ?? []).map((l) => l.target_id))];
  const [{ data: schedules }, { data: brags }] = await Promise.all([
    scheduleIds.length
      ? admin.from("schedules").select("id, title, author_id").in("id", scheduleIds).eq("status", "published").is("moderated_at", null)
      : Promise.resolve({ data: [] as { id: number; title: string; author_id: string | null }[] }),
    bragIds.length
      ? admin.from("brags").select("id, name_ko, body, kind, author_id").in("id", bragIds).eq("status", "published").is("moderated_at", null)
      : Promise.resolve({ data: [] as { id: number; name_ko: string | null; body: string; kind: string; author_id: string }[] }),
  ]);
  // 회원별: 글마다 새로 받은 수
  type Got = { label: string; count: number; url: string };
  const byAuthor = new Map<string, Map<string, Got>>();
  const add = (author: string, key: string, label: string, url: string) => {
    const mine = byAuthor.get(author) ?? new Map<string, Got>();
    const got = mine.get(key) ?? { label, count: 0, url };
    got.count++;
    mine.set(key, got);
    byAuthor.set(author, mine);
  };
  const scheduleById = new Map((schedules ?? []).map((s) => [s.id, s]));
  // 제보받아 올린 일정의 저장 깃털은 그 아이디로 인증한 제보자에게 간다(아직 인증한 회원이 없으면 아무에게도 알리지 않는다)
  const { data: reported } = scheduleIds.length ? await admin.from("schedule_reporters").select("schedule_id, handle").in("schedule_id", scheduleIds) : { data: [] };
  const handleOf = new Map((reported ?? []).map((r) => [r.schedule_id, r.handle]));
  const handles = [...new Set(handleOf.values())];
  const { data: reporters } = handles.length ? await admin.from("profiles").select("id, threads_handle").in("threads_handle", handles) : { data: [] };
  const reporterOf = new Map((reporters ?? []).map((p) => [p.threads_handle, p.id]));
  for (const s of saves ?? []) {
    const sc = scheduleById.get(Number(s.ref));
    if (!sc) continue;
    const handle = handleOf.get(sc.id);
    const owner = handle ? reporterOf.get(handle) : sc.author_id;
    if (!owner || owner === s.user_id) continue;
    add(owner, `s${sc.id}`, `${sc.title} · 저장`, `/schedule/${sc.id}`);
  }
  const bragById = new Map((brags ?? []).map((b) => [b.id, b]));
  for (const l of likes ?? []) {
    const b = bragById.get(l.target_id);
    if (!b || b.author_id === l.user_id) continue;
    const name = (b.name_ko || b.body.split("\n")[0] || (b.kind === "pick" ? "추천템" : "자랑글")).slice(0, 40);
    add(b.author_id, `b${b.id}`, `${name} · 좋아요`, "/me");
  }
  if (byAuthor.size === 0) return { users: 0 };

  const claimed = await claim([...byAuthor.keys()], () => `reaction:${today}`);
  let users = 0;
  for (const [author, got] of byAuthor) {
    if (!claimed.has(author)) continue;
    const list = [...got.values()].sort((a, b) => b.count - a.count);
    const total = list.reduce((n, g) => n + g.count, 0);
    const body = [...list.slice(0, 3).map((g) => `· ${g.label} ${g.count}`), ...(list.length > 3 ? [`외 ${list.length - 3}개`] : [])].join("\n");
    await admin.from("notifications").insert({
      user_id: author,
      // 저장·좋아요 하나에 깃털 2개
      title: `내 글에 깃털 ${total * 2}개가 왔어요`,
      body,
      url: list.length === 1 ? list[0].url : "/me",
      kind: "reaction",
    });
    users++;
  }
  return { users };
}
