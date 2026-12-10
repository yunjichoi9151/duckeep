"use client";

// 팝업·전시 기간 상태(진행 중 · D-3 · 종료). 날마다 바뀌어서 브라우저에서 오늘 날짜로 계산한다.
import { Badge } from "@otbon/react";
import { periodStatus } from "@duckeep/shared";
import { useSeoulToday } from "@/lib/use-seoul-today";

export function PeriodBadge({ startsOn, endsOn }: { startsOn: string | null; endsOn: string | null }) {
  const today = useSeoulToday();
  const status = today ? periodStatus(startsOn, endsOn, today) : null;
  if (!status) return null;
  return (
    <Badge tone={status.state === "ongoing" ? "success" : status.state === "upcoming" ? "info" : "neutral"}>
      {status.label}
    </Badge>
  );
}
