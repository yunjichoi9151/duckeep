"use client";

// 일정 화면의 버튼: 저장(이 기기), 휴대폰 캘린더에 추가(.ics), 공유, 구글 캘린더 글자 링크, 그리고 눌렀는지 세는 링크들.
import { useEffect, type ReactNode } from "react";
import { Badge, Button, TextButton, toast } from "@otbon/react";
import { addDays, scheduleStatus } from "@duckeep/shared";
import { CalendarIcon, ExternalIcon, BookmarkIcon } from "@/components/icons";
import { track } from "@/components/post/track";
import { ShareButton } from "@/components/post/share-button";
import { savedSchedules } from "@/lib/saved";
import { useSeoulToday } from "@/lib/use-seoul-today";

type Item = { id: number; href: string; title: string; startsOn: string; endsOn: string | null; location: string | null; note: string };

export function ScheduleViewTracker({ id }: { id: number }) {
  useEffect(() => track({ kind: "view", scheduleId: id }), [id]);
  return null;
}

export function ScheduleStatusBadge({ startsOn, endsOn }: { startsOn: string; endsOn: string | null }) {
  const today = useSeoulToday();
  if (!today) return null;
  const s = scheduleStatus(startsOn, endsOn, today);
  return <Badge tone={s.state === "ongoing" ? "success" : s.state === "upcoming" ? "info" : "neutral"}>{s.label}</Badge>;
}

/** 구글 캘린더 "일정 추가" 주소(하루 종일 일정, 끝날은 다음 날로) */
function googleCalendarUrl(item: Item): string {
  const d = (s: string) => s.replaceAll("-", "");
  const end = addDays(item.endsOn ?? item.startsOn, 1);
  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", item.title);
  url.searchParams.set("dates", `${d(item.startsOn)}/${d(end)}`);
  url.searchParams.set("details", [item.note, new URL(item.href, window.location.origin).toString()].filter(Boolean).join("\n\n"));
  if (item.location) url.searchParams.set("location", item.location);
  return url.toString();
}

export function ScheduleActions({ item }: { item: Item }) {
  const saved = savedSchedules.useHas(item.id);
  return (
    <>
      <Button
        variant="neutral"
        size="sm"
        iconStart={<BookmarkIcon filled={!!saved} />}
        aria-pressed={!!saved}
        onPress={() => {
          const now = savedSchedules.toggle({ id: item.id, href: item.href, title: item.title, startsOn: item.startsOn, endsOn: item.endsOn });
          if (now) track({ kind: "save", scheduleId: item.id });
          toast.show({ message: now ? "일정을 저장했어요. 위쪽 찜에서 다시 볼 수 있어요" : "저장을 풀었어요", icon: "success" });
        }}
      >
        {saved ? "저장함" : "저장"}
      </Button>
      <Button
        variant="neutral"
        size="sm"
        iconStart={<CalendarIcon />}
        href={`${item.href}/ics`}
        onPress={() => track({ kind: "calendar", scheduleId: item.id })}
      >
        캘린더에 추가
      </Button>
      <ShareButton title={item.title} path={item.href} />
    </>
  );
}

/** 정보 표의 "구글 캘린더에 추가" 글자 링크. 버튼 줄을 줄이려고 기간 줄 아래에 둔다 */
export function GoogleCalendarLink({ item }: { item: Item }) {
  return (
    <TextButton
      size="sm"
      iconEnd={<ExternalIcon />}
      onPress={() => {
        track({ kind: "calendar", scheduleId: item.id });
        window.open(googleCalendarUrl(item), "_blank", "noopener");
      }}
    >
      구글 캘린더에 추가
    </TextButton>
  );
}

/** 정보 표 안의 바깥 링크(길찾기·공식 공지). 글자 링크 모양, 눌렀는지 센다 */
export function ScheduleTextLink({ href, scheduleId, placeId, children }: { href: string; scheduleId: number; placeId?: number; children: ReactNode }) {
  return (
    <TextButton
      href={href}
      isExternal
      size="sm"
      iconEnd={<ExternalIcon />}
      onPress={() => track(placeId ? { kind: "route", placeId, scheduleId } : { kind: "click", scheduleId })}
    >
      {children}
    </TextButton>
  );
}

/** 바깥으로 나가는 링크(구매처·공식 공지·길찾기). 눌렀는지 센다 */
export function ScheduleOutLink({
  href,
  scheduleId,
  placeId,
  children,
  variant = "outline",
}: {
  href: string;
  scheduleId: number;
  placeId?: number;
  children: ReactNode;
  variant?: "primary" | "outline" | "neutral";
}) {
  return (
    <Button
      href={href}
      isExternal
      variant={variant}
      size="sm"
      iconEnd={<ExternalIcon />}
      onPress={() => track(placeId ? { kind: "route", placeId, scheduleId } : { kind: "click", scheduleId })}
    >
      {children}
    </Button>
  );
}
