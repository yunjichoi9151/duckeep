import { periodStatus } from "@duckeep/shared";
import type { BadgeTone } from "@otbon/react-native";

/** 일정 배지. 진행 중이면 "진행 중"(accent), 열리기 전이면 "D-3"(neutral), 끝났으면 null */
export function scheduleBadge(startsOn: string, endsOn: string | null, today: string): { label: string; tone: BadgeTone } | null {
  const s = periodStatus(startsOn, endsOn ?? startsOn, today);
  if (!s || s.state === "ended") return null;
  if (s.state === "ongoing") return { label: "진행 중", tone: "accent" };
  return { label: s.label, tone: "neutral" };
}

/** "12월 17일 ~ 2월 15일", 하루짜리면 "12월 17일" */
export function periodText(startsOn: string, endsOn: string | null): string {
  const f = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일`;
  if (!endsOn || endsOn === startsOn) return f(startsOn);
  return `${f(startsOn)} ~ ${f(endsOn)}`;
}
