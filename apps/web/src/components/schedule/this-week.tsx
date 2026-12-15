"use client";

// 홈의 "이번 주 일정"(서울 기준 월~일). 즐겨찾기한 최애의 일정을 먼저 보여 준다.
// 이번 주에 일정이 없으면 다가오는 일정을 대신 보여 준다. 날마다 바뀌어서 브라우저에서 오늘 날짜로 고른다.
import { TextButton } from "@otbon/react";
import { compareSchedules, overlaps, scheduleStatus, weekOf } from "@duckeep/shared";
import type { ScheduleCard } from "@/lib/content";
import { favoriteTags } from "@/lib/saved";
import { useSeoulToday } from "@/lib/use-seoul-today";
import { matchesFavorites } from "./match";
import { ScheduleList } from "./schedule-list";
import styles from "./schedule.module.css";

const LIMIT = 6;

export function ThisWeek({ schedules }: { schedules: ScheduleCard[] }) {
  const today = useSeoulToday();
  const favorites = new Set(favoriteTags.useList().map((f) => f.id));
  if (!today || !schedules.length) return null;

  const week = weekOf(today);
  const live = schedules.filter((s) => scheduleStatus(s.startsOn, s.endsOn, today).state !== "ended");
  const byFavoriteThenDate = (a: ScheduleCard, b: ScheduleCard) =>
    Number(matchesFavorites(b.tags, favorites)) - Number(matchesFavorites(a.tags, favorites)) || compareSchedules(a, b, today);

  const thisWeek = live.filter((s) => overlaps(s.startsOn, s.endsOn, week.start, week.end)).sort(byFavoriteThenDate);
  const items = thisWeek.length ? thisWeek : live.sort(byFavoriteThenDate);
  if (!items.length) return null;
  const title = thisWeek.length ? "이번 주 일정" : "다가오는 일정";

  return (
    <section className={styles.section} aria-labelledby="this-week-title">
      <div className={styles.head}>
        <h2 id="this-week-title" className={styles.title}>
          {title}
        </h2>
        <TextButton href="/schedule" variant="neutral" size="sm">
          전체 일정
        </TextButton>
      </div>
      {favorites.size && !items.some((s) => matchesFavorites(s.tags, favorites)) ? (
        <p className={styles.caption}>즐겨찾기한 최애의 일정은 아직 없어요.</p>
      ) : null}
      <ScheduleList items={items.slice(0, LIMIT)} label={title} />
    </section>
  );
}
