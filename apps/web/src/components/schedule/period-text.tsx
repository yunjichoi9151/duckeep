"use client";

// 일정 기간 글자. 올해가 아닌 날짜에만 연도를 붙이는데, 올해는 브라우저에서 계산한다
// (일정 화면은 서버에서 미리 그려 두기 때문에 거기서는 지금 시각을 쓸 수 없다).
import { formatPeriodTime } from "@duckeep/shared";
import { useSeoulToday } from "@/lib/use-seoul-today";

export function PeriodText({
  startsOn,
  endsOn,
  startsAt,
  monthOnly,
  suffix = "",
}: {
  startsOn: string;
  endsOn: string | null;
  startsAt: string | null;
  monthOnly: boolean;
  suffix?: string;
}) {
  const year = useSeoulToday()?.slice(0, 4);
  return <>{`${formatPeriodTime(startsOn, endsOn, startsAt, monthOnly, year)}${suffix}`}</>;
}
