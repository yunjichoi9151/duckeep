"use client";

// 홈 "새로 올라온 일정": 최근 7일 안에 공개된, 아직 안 끝난 일정을 새로 올라온 순으로(포스터 카드 가로 줄).
// 자주 들어오는 사람이 "뭐가 새로 떴는지" 바로 보게 한다. 없으면 줄 자체를 숨긴다.
import { addDays, scheduleStatus, toSeoulDate } from "@duckeep/shared";
import type { ScheduleCard } from "@/lib/content";
import { favoriteTags } from "@/lib/saved";
import { useSeoulToday } from "@/lib/use-seoul-today";
import { PosterCard } from "./poster-card";
import { SectionHead } from "./section-head";
import styles from "./home.module.css";

const LIMIT = 10;
const DAYS = 7;

export function FreshRail({ schedules, renderDay, moreHref = "/schedule?view=new" }: { schedules: ScheduleCard[]; renderDay: string; moreHref?: string }) {
  const today = useSeoulToday() ?? renderDay;
  const favorites = new Set(favoriteTags.useList().map((f) => f.id));
  const since = addDays(today, -(DAYS - 1));
  const items = schedules
    .filter((s) => s.publishedAt && toSeoulDate(s.publishedAt) >= since)
    .filter((s) => scheduleStatus(s.startsOn, s.endsOn, today, s.kind, s.monthOnly).state !== "ended")
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
    .slice(0, LIMIT);
  if (!items.length) return null;

  return (
    <section className={styles.section} aria-labelledby="fresh-title">
      <SectionHead id="fresh-title" title="새로 올라온 일정" moreHref={moreHref} moreLabel="더 보기" />
      <ul className={styles.rail}>
        {items.map((s) => (
          <PosterCard key={s.id} s={s} favorites={favorites} />
        ))}
      </ul>
    </section>
  );
}
