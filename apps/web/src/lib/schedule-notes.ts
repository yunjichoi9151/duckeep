// 일정 화면의 현장 소식·다녀온 후기에서 함께 쓰는 값(화면·서버 공용).
export const NOTE_STATES = {
  crowded: "줄 길어요",
  quiet: "한산해요",
  sold_out: "품절 있어요",
  perk_out: "특전 소진",
  closed: "문 닫았어요",
} as const;
export type NoteState = keyof typeof NOTE_STATES;

/** 현장 소식은 이 시간 안의 것만 보여 준다(지난 소식은 오해를 부른다) */
export const LIVE_HOURS = 6;
export const REVIEW_PHOTOS = 4;

export type ScheduleNote = {
  id: number;
  kind: "live" | "review";
  state: NoteState | null;
  body: string;
  photoUrls: string[];
  createdAt: string;
  author: { nickname: string; threads: string | null; avatarUrl: string | null };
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
