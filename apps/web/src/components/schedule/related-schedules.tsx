"use client";

// 일정 화면 맨 아래: 같은 작품의 다른 일정(진행 중·다가오는 것만). 일정 하나를 보고 끝나지 않게 이어 준다
import Link from "next/link";
import { compareSchedules, scheduleStatus } from "@duckeep/shared";
import type { ScheduleCard, ScheduleTag } from "@/lib/content";
import { useSeoulToday } from "@/lib/use-seoul-today";
import { ScheduleRows } from "./schedule-rows";
import styles from "./related-schedules.module.css";

const LIMIT = 4;

/** 일정 태그에서 작품 이름만(캐릭터면 속한 작품) */
export function worksOf(tags: ScheduleTag[]): string[] {
  return [...new Set(tags.flatMap((t) => (t.work ? [t.work] : t.kind === "work" ? [t.name] : [])))];
}

export function RelatedSchedules({ currentId, tags, schedules }: { currentId: number; tags: ScheduleTag[]; schedules: ScheduleCard[] }) {
  const today = useSeoulToday();
  const works = worksOf(tags);
  if (!today || works.length === 0) return null;

  const items = schedules
    .filter((s) => s.id !== currentId && scheduleStatus(s.startsOn, s.endsOn, today, s.kind, s.monthOnly).state !== "ended")
    .filter((s) => worksOf(s.tags).some((w) => works.includes(w)))
    .sort((a, b) => compareSchedules(a, b, today));
  if (items.length === 0) return null;

  const main = works[0];
  return (
    <section className={styles.section} aria-labelledby="related-title">
      <div className={styles.head}>
        <h2 id="related-title" className={styles.title}>
          {works.length === 1 ? `${main}의 다른 일정` : "같은 작품의 다른 일정"}
        </h2>
        {/* 제목에 작품 이름이 있으면 링크는 "모아보기"만(이름이 두 번 나와 줄이 넘치지 않게). 여러 작품이면 어느 작품인지 붙인다 */}
        <Link href={`/tag/${encodeURIComponent(main)}`} className={styles.more} aria-label={`${main} 모아보기`}>
          {works.length === 1 ? "모아보기" : `${main} 모아보기`} ›
        </Link>
      </div>
      <ScheduleRows items={items.slice(0, LIMIT)} />
    </section>
  );
}
