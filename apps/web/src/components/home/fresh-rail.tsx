"use client";

// 홈 "새로 올라온 일정": 최근 7일 안에 공개된 일정을 새로 올라온 순으로(포스터 카드 가로 줄).
// 판매일이 이미 지난 것도 최근에 올라왔으면 신상품 소식이라 넣는다.
// 자주 들어오는 사람이 "뭐가 새로 떴는지" 바로 보게 한다. 없으면 줄 자체를 숨긴다.
import { addDays, toSeoulDate } from "@duckeep/shared";
import type { ScheduleCard } from "@/lib/content";
import { Badge } from "@otbon/react";
import { favoriteTags } from "@/lib/saved";
import { useSeoulToday } from "@/lib/use-seoul-today";
import { useHydrated } from "@/lib/use-hydrated";
import { PosterCard } from "./poster-card";
import { SectionHead } from "./section-head";
import styles from "./home.module.css";

const LIMIT = 10;
const DAYS = 7;

export function FreshRail({ schedules, renderDay, moreHref = "/schedule?view=new" }: { schedules: ScheduleCard[]; renderDay: string; moreHref?: string }) {
  const today = useSeoulToday() ?? renderDay;
  const favorites = new Set(favoriteTags.useList().map((f) => f.id));
  const hydrated = useHydrated();
  const since = addDays(today, -(DAYS - 1));
  const items = schedules
    .filter((s) => s.publishedAt && toSeoulDate(s.publishedAt) >= since)
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
    .slice(0, LIMIT);
  if (!items.length) return null;
  // 왼쪽 위 배지: 진행 상태 대신 올라온 때(위 "이번 주" 줄과 쓰임새가 갈리게)
  const uploaded = (s: ScheduleCard) => {
    const n = Math.round((Date.parse(today) - Date.parse(toSeoulDate(s.publishedAt!))) / 86_400_000);
    return n <= 0 ? "오늘 올라옴" : n === 1 ? "어제 올라옴" : `${n}일 전`;
  };

  return (
    <section className={styles.section} aria-labelledby="fresh-title">
      <SectionHead id="fresh-title" title="새로 올라온 일정" moreHref={moreHref} moreLabel="더 보기" />
      <ul className={styles.rail} data-fav-wait={hydrated ? undefined : ""}>
        {items.map((s) => (
          <PosterCard key={s.id} s={s} favorites={favorites} badge={<Badge tone="accent">{uploaded(s)}</Badge>} />
        ))}
      </ul>
    </section>
  );
}
