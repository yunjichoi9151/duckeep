"use client";

// 일정 상태 배지. 열리기 전: [D-3] · 진행 중: [진행 중] 마감 D-28 · 끝남: [종료]
// 진행 중에 그냥 "D-28"이라고 쓰면 오픈까지 남은 날(D-3)과 헷갈려서, 마감까지는 "마감 D-n"으로 따로 적는다.
// 마감 7일 이하면 빨간 글자, 마지막 날은 "오늘 마감". 날마다 바뀌어서 브라우저에서 오늘 날짜로 계산한다.
import { Badge } from "@otbon/react";
import { scheduleLastDay, scheduleStatus } from "@duckeep/shared";
import { useSeoulToday } from "@/lib/use-seoul-today";
import styles from "./schedule.module.css";

const dayNum = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));

export function ScheduleBadges({ startsOn, endsOn, onImage = false }: { startsOn: string; endsOn: string | null; onImage?: boolean }) {
  const today = useSeoulToday();
  if (!today) return null;
  const status = scheduleStatus(startsOn, endsOn, today);
  if (status.state === "ended") return <Badge tone="neutral">종료</Badge>;
  if (status.state === "upcoming") return <Badge tone="neutral">{status.label}</Badge>;

  // 진행 중: 하루짜리(끝나는 날 없음)는 "오늘"만
  if (!endsOn || endsOn === startsOn) return <Badge tone="success">{status.label}</Badge>;
  const left = Math.round((dayNum(scheduleLastDay(startsOn, endsOn)) - dayNum(today)) / 86400000);
  const close = left <= 7;
  return (
    <span className={styles.badges}>
      <Badge tone="success">진행 중</Badge>
      <span className={[onImage ? styles.deadlineOnImage : styles.deadline, close ? styles.deadlineClose : ""].join(" ")}>
        {left === 0 ? "오늘 마감" : `마감 D-${left}`}
      </span>
    </span>
  );
}
