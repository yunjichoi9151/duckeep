"use client";

// 일정 화면의 버튼: 저장(= 알림 신청), 그리고 눌렀는지 세는 링크.
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { useMember } from "@/components/member/use-member";
import styles from "./schedule-actions.module.css";
import { Badge, Button, toast } from "@otbon/react";
import { scheduleStatus } from "@duckeep/shared";
import { ExternalIcon, BookmarkIcon } from "@/components/icons";
import { track } from "@/components/post/track";
import { savedSchedules } from "@/lib/saved";
import { useSeoulToday } from "@/lib/use-seoul-today";
import { NightAlertSwitch, useNightAlertAsk } from "./night-alert";

type Item = { id: number; href: string; title: string; startsOn: string; endsOn: string | null; startsAt: string | null; location: string | null; note: string };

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

const noSubscribe = () => () => {};

/** 일정 저장 = 알림 신청. 화면 아래 큰 버튼(좁은 화면에서는 아래에 붙어 있다).
 *  저장했는데 알림을 못 받는 상태면(로그인 전·이 기기 알림 꺼짐) 버튼 바로 위에 다음 할 일을 알려 준다 */
export function ScheduleSaveButton({ item, withAlert: alertOn }: { item: Item; withAlert: boolean }) {
  const saved = savedSchedules.useHas(item.id);
  // 끝난 일정은 알릴 게 없으니 그냥 "저장하기"
  const today = useSeoulToday();
  const ended = !!today && scheduleStatus(item.startsOn, item.endsOn, today).state === "ended";
  const withAlert = alertOn && !ended;
  const { ready, userId } = useMember();
  const night = useNightAlertAsk();
  // 이 기기의 알림 허용 상태(서버에서 그릴 때는 모름 → null)
  const permission = useSyncExternalStore(
    noSubscribe,
    () => (typeof Notification === "undefined" ? "unsupported" : Notification.permission),
    () => null,
  );

  const hint = !withAlert || !saved || !ready
    ? null
    : !userId
      ? { text: "알림은 로그인한 분께만 보내 드려요. 지금은 이 기기에만 저장됐어요.", label: "로그인하고 알림 받기", href: `/login?next=${encodeURIComponent(item.href)}` }
      : permission && permission !== "granted"
        ? { text: "이 기기에서 알림이 아직 꺼져 있어요.", label: "알림 켜기", href: "/notifications/settings" }
        : null;

  return (
    <div className={styles.save}>
      {hint ? (
        <p className={styles.hint} role="status">
          <span>{hint.text}</span>
          <Link href={hint.href} className={styles.hintLink}>
            {hint.label}
          </Link>
        </p>
      ) : null}
      <Button
        size="lg"
        isFullWidth
        variant={saved ? "secondary" : "primary"}
        iconStart={<BookmarkIcon filled={!!saved} />}
        aria-pressed={!!saved}
        onPress={() => {
          const now = savedSchedules.toggle({ id: item.id, href: item.href, title: item.title, startsOn: item.startsOn, endsOn: item.endsOn, startsAt: item.startsAt });
          if (now) track({ kind: "save", scheduleId: item.id });
          // 밤에 울리는 일정은 알림을 받을지 묻는다(묻는 창이 뜨면 저장 안내는 생략)
          if (!(now && withAlert && night.ask(item.id, item.startsAt)))
            toast.show({ message: now ? "저장했어요" : "저장을 풀었어요", icon: "success" });
        }}
      >
        {saved ? "저장한 일정" : withAlert ? "저장하고 알림 받기" : "저장하기"}
      </Button>
      {withAlert && saved ? <NightAlertSwitch id={item.id} startsAt={item.startsAt} /> : null}
      {night.dialog}
    </div>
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
