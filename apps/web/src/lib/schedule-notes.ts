// 일정 화면의 실시간 소식·다녀온 후기에서 함께 쓰는 값(화면·서버 공용).
export const NOTE_STATES = {
  crowded: "줄 길어요",
  quiet: "한산해요",
  sold_out: "품절 있어요",
  perk_out: "특전 소진",
  closed: "문 닫았어요",
} as const;
export type NoteState = keyof typeof NOTE_STATES;

/** "지금 상황" 요약은 이 시간 안의 소식만 센다(지난 상황으로 헛걸음하지 않게) */
export const SUMMARY_HOURS = 2;
/** 목록을 한 번에 불러오는 개수 */
export const PAGE_SIZE = 20;
export const REVIEW_PHOTOS = 4;

export type ScheduleNote = {
  id: number;
  kind: "live" | "review";
  state: NoteState | null;
  body: string;
  photoUrls: string[];
  createdAt: string;
  author: { id: string | null; nickname: string; threads: string | null; avatarUrl: string | null; levelStep?: number };
  mine: boolean;
};

/** "방금", "12분 전", "3시간 전", "어제", "5월 3일" */
export function timeAgo(iso: string, now: number): string {
  const min = Math.floor((now - new Date(iso).getTime()) / 60000);
  if (min < 1) return "방금";
  if (min < 60) return `${min}분 전`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}시간 전`;
  if (h < 48) return "어제";
  const d = new Date(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

/** 한국 시간 기준 그 날(YYYY-MM-DD) */
export function seoulDay(iso: string | number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(iso));
}

/** 소식 묶음 이름: 최근 1시간 / 오늘 / 어제 / 12월 16일. old면 지난 날(접어서 흐리게 보여 줄 것) */
export function noteGroup(iso: string, now: number): { key: string; label: string; old: boolean } {
  const day = seoulDay(iso);
  const today = seoulDay(now);
  if (day === today) {
    return now - new Date(iso).getTime() < 3600_000 ? { key: "hour", label: "최근 1시간", old: false } : { key: "today", label: "오늘", old: false };
  }
  if (day === seoulDay(now - 86400_000)) return { key: day, label: "어제", old: true };
  return { key: day, label: `${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일`, old: true };
}

/** 오늘이면 "12분 전", 지난 날이면 "오후 3:20" */
export function noteTime(iso: string, now: number): string {
  if (seoulDay(iso) === seoulDay(now)) return timeAgo(iso, now);
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}
