"use client";

// 최애 페이지의 일정 탭: 진행 중·다가오는 일정. 지난 일정은 아래에 따로.
import { compareSchedules, scheduleStatus } from "@duckeep/shared";
import type { ScheduleCard } from "@/lib/content";
import { useSeoulToday } from "@/lib/use-seoul-today";
import { ScheduleRows } from "./schedule-rows";
import styles from "./schedule.module.css";

export function TagSchedules({ schedules, name }: { schedules: ScheduleCard[]; name: string }) {
  const today = useSeoulToday();
  if (!today) return null;
  const sorted = [...schedules].sort((a, b) => compareSchedules(a, b, today));
  const live = sorted.filter((s) => scheduleStatus(s.startsOn, s.endsOn, today, s.kind, s.monthOnly).state !== "ended");
  const past = sorted.filter((s) => scheduleStatus(s.startsOn, s.endsOn, today, s.kind, s.monthOnly).state === "ended");
  return (
    <div className={styles.section} aria-label={`#${name} 일정`}>
      {live.length ? (
        <ScheduleRows items={live} />
      ) : (
        <p className={styles.caption}>지금 진행 중이거나 다가오는 일정이 없어요.</p>
      )}
      {past.length ? (
        <>
          <h3 className={styles.title}>지난 일정</h3>
          <ScheduleRows items={past} />
        </>
      ) : null}
    </div>
  );
}
