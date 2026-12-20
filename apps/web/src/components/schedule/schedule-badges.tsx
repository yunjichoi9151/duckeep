"use client";

// 일정 상태 배지 하나. 열리기 전: [오픈 D-3] · 진행 중: [마감 D-28] · 하루짜리 당일: [오늘] · 끝남: [종료]
// "마감 D-n"이 이미 진행 중이라는 뜻이라 "진행 중"을 따로 붙이지 않는다. 모두 색 있는 바탕 글씨.
// 마감 7일 이하면 빨간 계열, 마지막 날은 "오늘 마감". 판매는 시작 전 [판매 D-n]·첫날 [오늘 판매 시작],
// 그 뒤로는 마감이 있으면 행사처럼 [마감 D-n], 없으면 [판매 중].
// 날짜가 월까지만 정해진 판매는 [3월 판매 예정] 등(D-day 없음).
// 날마다 바뀌어서 브라우저에서 오늘 날짜로 계산한다.
import { Badge } from "@otbon/react";
import { isAnimeKind, scheduleLastDay, scheduleStatus } from "@duckeep/shared";
import { useSeoulToday } from "@/lib/use-seoul-today";

const dayNum = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));

export function ScheduleBadges({
  startsOn,
  endsOn,
  kind,
  monthOnly,
}: {
  startsOn: string;
  endsOn: string | null;
  kind?: string | null;
  monthOnly?: boolean;
  onImage?: boolean;
}) {
  const today = useSeoulToday();
  if (!today) return null;
  const status = scheduleStatus(startsOn, endsOn, today, kind, monthOnly);
  // 월까지만 정해진 판매: "3월 판매 예정" · "이번 달 판매 예정" · "판매일 미정"
  if (monthOnly) return <Badge tone="accent">{status.label}</Badge>;
  if (status.state === "ended") return <Badge tone="neutral">{status.label}</Badge>;
  // 판매: 시작 전·첫날·마감 없는 판매 중은 글자 그대로, 마감이 있는 판매 중은 아래 행사와 같은 "마감 D-n"
  // 애니: "개봉 D-n" · "오늘 개봉" · "상영 중" / "방영 D-n" · "오늘 첫 방송" · "방영 중"
  const saleWithEnd = kind === "release" && status.label === "판매 중" && !!endsOn && endsOn !== startsOn;
  if ((kind === "release" && !saleWithEnd) || isAnimeKind(kind)) return <Badge tone={status.state === "upcoming" ? "accent" : "success"}>{status.label}</Badge>;
  if (status.state === "upcoming") return <Badge tone="accent">{`오픈 ${status.label}`}</Badge>;
  // 진행 중: 하루짜리(끝나는 날 없음)는 "오늘"만
  if (!endsOn || endsOn === startsOn) return <Badge tone="success">{status.label}</Badge>;
  const left = Math.round((dayNum(scheduleLastDay(startsOn, endsOn, kind)) - dayNum(today)) / 86400000);
  return <Badge tone={left <= 7 ? "danger" : "success"}>{left === 0 ? "오늘 마감" : `마감 D-${left}`}</Badge>;
}
