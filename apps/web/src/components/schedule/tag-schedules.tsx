"use client";

// 작품·캐릭터 모아보기의 일정 탭: 진행 중·다가오는 일정을 포스터 카드 격자로(폰 두 칸, 넓은 화면은 더 여러 칸).
// 저장한 일정 화면과 같은 카드라 사진 위 저장·관심 작품 별이 그대로 있다. 지난 일정은 아래에 따로.
import { compareSchedules, scheduleStatus } from "@duckeep/shared";
import type { ScheduleCard } from "@/lib/content";
import { favoriteTags } from "@/lib/saved";
import { useSeoulToday } from "@/lib/use-seoul-today";
import { PosterCard } from "@/components/home/poster-card";
import homeStyles from "@/components/home/home.module.css";
import styles from "./schedule.module.css";

export function TagSchedules({ schedules, name }: { schedules: ScheduleCard[]; name: string }) {
  const today = useSeoulToday();
  const favorites = new Set(favoriteTags.useList().map((f) => f.id));
  if (!today) return null;
  const sorted = [...schedules].sort((a, b) => compareSchedules(a, b, today));
  const live = sorted.filter((s) => scheduleStatus(s.startsOn, s.endsOn, today, s.kind, s.monthOnly).state !== "ended");
  const past = sorted.filter((s) => scheduleStatus(s.startsOn, s.endsOn, today, s.kind, s.monthOnly).state === "ended");
  const grid = (items: ScheduleCard[], label: string) => (
    <ul className={homeStyles.posterGrid} aria-label={label}>
      {items.map((s) => (
        <PosterCard key={s.id} s={s} favorites={favorites} inGrid />
      ))}
    </ul>
  );
  return (
    <div className={styles.section} aria-label={`#${name} 일정`}>
      {live.length ? grid(live, "진행 중·다가오는 일정") : <p className={styles.caption}>지금 진행 중이거나 다가오는 일정이 없어요.</p>}
      {past.length ? (
        <>
          <h3 className={styles.title}>지난 일정</h3>
          {grid(past, "지난 일정")}
        </>
      ) : null}
    </div>
  );
}
