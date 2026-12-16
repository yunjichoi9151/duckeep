// 무엇을 누구에게 알릴지 정하고 보낸다(서버 전용). /api/push/run이 Supabase 예약 작업에 불려서 실행한다.
//   briefing(매일 9시): 오늘 열리는 하루짜리 일정 + 기간이 긴 일정의 오픈 날·마감 날. 한 통으로 묶는다
//   soon(5분마다): 시작 시각이 있는 하루짜리 일정이 10~15분 뒤에 시작하면 일정마다 한 통(티켓팅·선착순)
// 받는 사람: 알림을 켠 회원 중 그 일정을 저장했거나, 일정의 태그(작품이면 작품, 캐릭터면 캐릭터·속한 작품)를 최애로 즐겨찾기한 사람.
// 같은 알림은 push_log로 한 번만 보낸다(예약 작업이 겹치거나 다시 불려도).
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPush, type PushTarget } from "@/lib/push";
import type { PushPayload } from "@/lib/push-config";

type Row = {
  id: number;
  title: string;
  starts_on: string;
  ends_on: string | null;
  starts_at: string | null;
  places: { country: string | null } | null;
  schedule_tags: { tags: { name: string; work: { name: string } | null } | null }[];
};

type Item = { id: number; title: string; label: string; sortKey: string; names: string[] };

const COLUMNS = "id, title, starts_on, ends_on, starts_at, places(country), schedule_tags(tags(name, work:work_id(name)))";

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
/** 해외 일정의 시각은 현지 시각이라 10분 전 알림에서 뺀다(국내·온라인만) */
const isDomestic = (r: Row) => !r.places?.country || r.places.country === "KR";

type Audience = {
  /** 회원별 기기 */
  devices: Map<string, PushTarget[]>;
  favorites: Map<string, Set<string>>;
  saved: Map<string, Set<number>>;
  settings: Map<string, { briefing: boolean; soon: boolean }>;
};

/** 알림을 켠 회원과 그 회원의 최애·저장한 일정 */
async function loadAudience(): Promise<Audience> {
  const admin = createAdminClient();
  const { data: subs } = await admin.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth");
  const devices = new Map<string, PushTarget[]>();
  for (const s of subs ?? []) {
    const list = devices.get(s.user_id) ?? [];
    list.push({ id: s.id, endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth });
    devices.set(s.user_id, list);
  }
  const users = [...devices.keys()];
  const favorites = new Map<string, Set<string>>();
  const saved = new Map<string, Set<number>>();
  const settings = new Map<string, { briefing: boolean; soon: boolean }>();
  if (users.length === 0) return { devices, favorites, saved, settings };

  const [{ data: saves }, { data: prefs }] = await Promise.all([
    admin.from("member_saves").select("user_id, kind, ref").in("user_id", users).in("kind", ["tag", "schedule"]),
    admin.from("notification_settings").select("user_id, briefing, soon").in("user_id", users),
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
    }
  }
  for (const p of prefs ?? []) settings.set(p.user_id, { briefing: p.briefing, soon: p.soon });
  return { devices, favorites, saved, settings };
}

function wants(a: Audience, userId: string, item: Item): boolean {
  if (a.saved.get(userId)?.has(item.id)) return true;
  const fav = a.favorites.get(userId);
  return !!fav && item.names.some((n) => fav.has(n));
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
  const { data } = await baseQuery().or(`starts_on.eq.${today},ends_on.eq.${today}`);
  const rows = (data ?? []) as unknown as Row[];
  const items: Item[] = [];
  for (const r of rows) {
    let label: string | null = null;
    if (isOneDay(r)) {
      if (r.starts_on === today) label = r.starts_at ? `${shortTime(r.starts_at)} ${r.title}` : `오늘 ${r.title}`;
    } else if (r.starts_on === today) {
      label = `오픈 ${r.title}`;
    } else if (r.ends_on === today) {
      label = `마지막 날 ${r.title}`;
    }
    // 시각이 있는 일정을 먼저(시각 순), 그다음 오픈·마감
    if (label) items.push({ id: r.id, title: r.title, label, sortKey: r.starts_at && isOneDay(r) ? `0${r.starts_at}` : `1${r.title}`, names: tagNames(r) });
  }
  if (items.length === 0) return { users: 0, devices: 0 };
  items.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  const a = await loadAudience();
  const plan = new Map<string, Item[]>();
  for (const userId of a.devices.keys()) {
    if (a.settings.get(userId)?.briefing === false) continue;
    const mine = items.filter((i) => wants(a, userId, i));
    if (mine.length) plan.set(userId, mine);
  }
  const fresh = await claim([...plan.keys()], () => `briefing:${today}`);
  let devices = 0;
  for (const [userId, mine] of plan) {
    if (!fresh.has(userId)) continue;
    const shown = mine.slice(0, 3).map((i) => `· ${i.label}`);
    if (mine.length > 3) shown.push(`외 ${mine.length - 3}개`);
    const payload: PushPayload = {
      title: `오늘의 덕질 일정 ${mine.length}개`,
      body: shown.join("\n"),
      url: mine.length === 1 ? `/schedule/${mine[0].id}` : "/schedule",
      tag: `briefing-${today}`,
    };
    devices += await sendPush(a.devices.get(userId) ?? [], payload);
  }
  return { users: fresh.size, devices };
}

/** 10분 전 알림. 5분마다 불려서 10~15분 뒤에 시작하는 일정을 알린다 */
export async function runSoon(now = new Date()): Promise<{ users: number; devices: number }> {
  const { today, minutes } = seoulNow(now);
  const from = minutes + 10;
  const to = minutes + 15;
  if (to > 24 * 60) return { users: 0, devices: 0 }; // 자정을 넘는 시각은 다루지 않는다(23:50 이후 시작)
  const { data } = await baseQuery()
    .eq("starts_on", today)
    .not("starts_at", "is", null)
    .gte("starts_at", `${hhmm(from)}:00`)
    .lt("starts_at", `${hhmm(to)}:00`);
  const rows = (data ?? []) as unknown as Row[];
  const items = rows
    .filter((r) => isOneDay(r) && isDomestic(r) && r.starts_at)
    .map((r) => ({ id: r.id, title: r.title, label: shortTime(r.starts_at!), sortKey: r.starts_at!, names: tagNames(r) }));
  if (items.length === 0) return { users: 0, devices: 0 };

  const a = await loadAudience();
  let users = 0;
  let devices = 0;
  for (const item of items) {
    const targets = [...a.devices.keys()].filter((u) => a.settings.get(u)?.soon !== false && wants(a, u, item));
    const fresh = await claim(targets, () => `soon:${item.id}:${today}`);
    for (const userId of fresh) {
      users++;
      devices += await sendPush(a.devices.get(userId) ?? [], {
        title: "10분 뒤 시작해요",
        body: `${item.title} · ${item.label}`,
        url: `/schedule/${item.id}`,
        tag: `soon-${item.id}`,
      });
    }
  }
  return { users, devices };
}
