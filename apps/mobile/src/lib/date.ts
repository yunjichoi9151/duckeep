import { toSeoulDate } from "@duckeep/shared";

/** 오늘(서울 기준) "2026-12-16" */
export function seoulToday(): string {
  return toSeoulDate(new Date().toISOString());
}

/** "2026-12-16"에 n일 더하기 */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 그 주 월요일 */
export function mondayOf(day: string): string {
  const w = new Date(`${day}T00:00:00Z`).getUTCDay(); // 0=일
  return addDays(day, w === 0 ? -6 : 1 - w);
}

const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];
export function weekdayLabel(day: string): string {
  return WEEKDAY[new Date(`${day}T00:00:00Z`).getUTCDay()];
}
