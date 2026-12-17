"use client";

// 홈 "이번 주 덕질 일정": 포스터 카드 가로 줄(넓은 화면은 5칸 격자).
// 이번 주(서울 기준 월~일)에 열려 있는 일정, 없으면 다가오는 일정. 관심 작품 일정이 먼저.
import Link from "next/link";
import { compareSchedules, formatPeriod, overlaps, scheduleStatus, weekOf } from "@duckeep/shared";
import type { ScheduleCard } from "@/lib/content";
import { favoriteTags, savedSchedules } from "@/lib/saved";
import { useSeoulToday } from "@/lib/use-seoul-today";
import { keepNumbers } from "@/lib/text";
import { Button } from "@otbon/react";
import { BookmarkIcon, CalendarIcon, PlusIcon, StarIcon } from "@/components/icons";
import { track } from "@/components/post/track";
import { ScheduleBadges } from "@/components/schedule/schedule-badges";
import { matchesFavorites } from "@/components/schedule/match";
import { SectionHead } from "./section-head";
import styles from "./home.module.css";

const LIMIT = 10;

export function PosterRail({
  schedules,
  more = { href: "/schedule", label: "전체 일정" },
  emptyText,
  emptyAction,
}: {
  schedules: ScheduleCard[];
  more?: { href: string; label: string };
  /** 작품으로 거른 결과가 비었을 때 보여 줄 말(없으면 섹션을 숨긴다) */
  emptyText?: string;
  /** 빈 상태 아래 버튼(예: 일정 올리기) */
  emptyAction?: { href: string; label: string };
}) {
  const today = useSeoulToday();
  const favorites = new Set(favoriteTags.useList().map((f) => f.id));
  if (!today) return null;

  const week = weekOf(today);
  const live = schedules.filter((s) => scheduleStatus(s.startsOn, s.endsOn, today).state !== "ended");
  const order = (a: ScheduleCard, b: ScheduleCard) =>
    Number(matchesFavorites(b.tags, favorites)) - Number(matchesFavorites(a.tags, favorites)) || compareSchedules(a, b, today);
  const thisWeek = live.filter((s) => overlaps(s.startsOn, s.endsOn, week.start, week.end)).sort(order);
  const items = (thisWeek.length ? thisWeek : live.sort(order)).slice(0, LIMIT);
  if (!items.length && !emptyText) return null;
  const mine = items.filter((s) => matchesFavorites(s.tags, favorites)).length;

  return (
    <section className={styles.section} aria-labelledby="week-title">
      <SectionHead
        id="week-title"
        title={thisWeek.length ? "이번 주 덕질 일정" : "다가오는 덕질 일정"}
        description={mine ? `★ 관심 작품 일정 ${mine}개가 있어요` : undefined}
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
      <ul className={styles.rail}>
        {items.map((s) => (
          <li key={s.id} className={styles.posterItem}>
            {/* 저장은 사진 오른쪽 위 아이콘 하나(링크 밖에 둬서 눌러도 일정 화면으로 가지 않는다) */}
            <PosterSave item={s} />
            <Link href={s.href} className={styles.poster}>
              <span className={styles.posterImage}>
                {s.thumbUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.thumbUrl} alt="" loading="lazy" />
                ) : (
                  <span className={styles.posterEmpty} aria-hidden="true">
                    <CalendarIcon />
                  </span>
                )}
                <span className={styles.posterBadges}>
                  {/* 관심 작품 일정이면 맨 앞에 별 */}
                  {matchesFavorites(s.tags, favorites) ? (
                    <span className={styles.favMark} aria-label="관심 작품">
                      <StarIcon filled />
                    </span>
                  ) : null}
                  <ScheduleBadges startsOn={s.startsOn} endsOn={s.endsOn} onImage />
                </span>
              </span>
              <span className={styles.cardTitle}>{keepNumbers(s.title)}</span>
              {/* 제목·기간·장소 세 줄. 줄마다 넘치면 말줄임이라 카드 높이가 같다 */}
              <span className={styles.cardMeta}>{formatPeriod(s.startsOn, s.endsOn)}</span>
              {placeName(s) ? <span className={styles.cardMeta}>{placeName(s)}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function placeName(s: { kind: string; place?: { name: string } | null }): string | null {
  return s.place?.name ?? (s.kind === "release" || s.kind === "preorder" ? "온라인" : null);
}

/** 사진 위 저장 아이콘: 저장 전에는 아이콘만(그림을 덜 가리게), 저장하면 초록 동그라미 바탕 */
function PosterSave({ item }: { item: ScheduleCard }) {
  const saved = !!savedSchedules.useHas(item.id);
  return (
    <button
      type="button"
      className={`${styles.posterSave} ${saved ? styles.posterSaved : ""}`}
      aria-pressed={saved}
      aria-label={saved ? `${item.title} 저장 풀기` : `${item.title} 저장`}
      onClick={() => {
        const now = savedSchedules.toggle({ id: item.id, href: item.href, title: item.title, startsOn: item.startsOn, endsOn: item.endsOn });
        if (now) track({ kind: "save", scheduleId: item.id });
      }}
    >
      <BookmarkIcon filled={saved} />
    </button>
  );
}
