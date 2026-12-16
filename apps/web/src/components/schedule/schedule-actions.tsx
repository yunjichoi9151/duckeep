"use client";

// 일정 화면의 버튼: 저장(이 기기), 휴대폰 캘린더에 추가(.ics), 공유, 그리고 눌렀는지 세는 링크.
import { useEffect, type ReactNode } from "react";
import { Badge, Button, toast } from "@otbon/react";
import { scheduleStatus } from "@duckeep/shared";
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
