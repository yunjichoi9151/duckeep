"use client";

// 홈 "이번 주 덕질 일정": 포스터 카드 가로 줄(넓은 화면은 5칸 격자).
// 이번 주(서울 기준 월~일)에 열려 있는 일정, 없으면 다가오는 일정. 관심 작품 일정이 먼저.
import { compareSchedules, overlaps, scheduleStatus, weekOf } from "@duckeep/shared";
import type { ScheduleCard } from "@/lib/content";
import { favoriteTags } from "@/lib/saved";
import { useSeoulToday } from "@/lib/use-seoul-today";
import { useHydrated } from "@/lib/use-hydrated";
import { Button } from "@otbon/react";
import { PlusIcon } from "@/components/icons";
import { PosterCard } from "./poster-card";
import { matchesFavorites } from "@/components/schedule/match";
import { SectionHead } from "./section-head";
import styles from "./home.module.css";

const LIMIT = 10;

export function PosterRail({
  schedules,
  more = { href: "/schedule", label: "전체 일정" },
  emptyText,
  emptyAction,
  renderDay,
}: {
  schedules: ScheduleCard[];
  more?: { href: string; label: string };
  /** 작품으로 거른 결과가 비었을 때 보여 줄 말(없으면 섹션을 숨긴다) */
  emptyText?: string;
  /** 빈 상태 아래 버튼(예: 일정 올리기) */
  emptyAction?: { href: string; label: string };
  /** 서버가 화면을 그린 날. 브라우저가 오늘을 알기 전 첫 화면에 쓴다(없으면 첫 화면에는 그리지 않는다) */
  renderDay?: string;
}) {
  const today = useSeoulToday() ?? renderDay ?? null;
  const favorites = new Set(favoriteTags.useList().map((f) => f.id));
  const hydrated = useHydrated();
  if (!today) return null;

  const week = weekOf(today);
  const live = schedules.filter((s) => scheduleStatus(s.startsOn, s.endsOn, today, s.kind, s.monthOnly).state !== "ended");
  const order = (a: ScheduleCard, b: ScheduleCard) =>
    Number(matchesFavorites(b.tags, favorites)) - Number(matchesFavorites(a.tags, favorites)) || compareSchedules(a, b, today);
  const thisWeek = live.filter((s) => !s.monthOnly && overlaps(s.startsOn, s.endsOn, week.start, week.end, s.kind)).sort(order);
  const items = (thisWeek.length ? thisWeek : live.sort(order)).slice(0, LIMIT);
  if (!items.length && !emptyText) return null;

  return (
    <section className={styles.section} aria-labelledby="week-title">
      <SectionHead
        id="week-title"
        title={thisWeek.length ? "이번 주 덕질 일정" : "다가오는 덕질 일정"}
        moreHref={more.href}
        moreLabel={more.label}
      />
      {!items.length ? (
        <div className={styles.railEmpty}>
          <p>{emptyText}</p>
          {emptyAction ? (
            <Button href={emptyAction.href} variant="secondary" size="sm" iconStart={<PlusIcon />}>
              {emptyAction.label}
            </Button>
          ) : null}
        </div>
      ) : null}
      <ul className={styles.rail} data-fav-wait={hydrated ? undefined : ""}>
        {items.map((s) => (
          <PosterCard key={s.id} s={s} favorites={favorites} />
        ))}
      </ul>
    </section>
  );
}
