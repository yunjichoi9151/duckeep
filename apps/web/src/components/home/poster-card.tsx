"use client";

// 일정 포스터 카드(홈 "이번 주 덕질 일정", 저장 화면 같이 쓴다).
// 사진(왼쪽 위 상태 배지 하나 · 오른쪽 위 저장 아이콘) → 제목(관심 작품이면 앞에 초록 별) → 장소 → 기간
import type { ReactNode } from "react";
import Link from "next/link";
import { formatPeriodTime } from "@duckeep/shared";
import { useSeoulToday } from "@/lib/use-seoul-today";
import type { ScheduleCard } from "@/lib/content";
import { savedSchedules } from "@/lib/saved";
import { keepNumbers } from "@/lib/text";
import { BookmarkIcon, CalendarIcon, StarIcon } from "@/components/icons";
import { track } from "@/components/post/track";
import { ScheduleBadges } from "@/components/schedule/schedule-badges";
import { matchesFavorites } from "@/components/schedule/match";
import { useNightAlertAsk } from "@/components/schedule/night-alert";
import styles from "./home.module.css";

export function PosterCard({
  s,
  favorites,
  inGrid = false,
  badge,
}: {
  s: ScheduleCard;
  favorites: Set<string>;
  inGrid?: boolean;
  /** 왼쪽 위 배지를 바꿀 때(예: 새로 올라온 일정은 "오늘 올라옴"). 없으면 진행 상태 */
  badge?: ReactNode;
}) {
  // 올해가 아닌 날짜에만 연도(브라우저에서 안다)
  const year = useSeoulToday()?.slice(0, 4);
  return (
    <li className={`${styles.posterItem} ${inGrid ? styles.posterInGrid : ""}`}>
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
            {badge ?? <ScheduleBadges startsOn={s.startsOn} endsOn={s.endsOn} kind={s.kind} monthOnly={s.monthOnly} onImage />}
          </span>
        </span>
        {/* 관심 작품 일정은 제목 앞에 초록 별(사진은 가리지 않는다) */}
        <span className={styles.cardTitle}>
          {matchesFavorites(s.tags, favorites) ? (
            <span className={styles.favStar} aria-label="관심 작품">
              <StarIcon filled />
            </span>
          ) : null}
          {keepNumbers(s.title)}
        </span>
        {/* 예매 사이트(NOL 티켓 등)처럼: 제목 → 장소(조금 진한 회색) → 기간(숫자만 짧게, 연한 회색).
            줄마다 넘치면 말줄임. 제목이 한 줄이면 장소·기간이 바로 아래에 붙는다 */}
        {placeName(s) ? <span className={styles.cardPlace}>{placeName(s)}</span> : null}
        <span className={styles.cardPeriod}>{s.monthOnly ? formatPeriodTime(s.startsOn, s.endsOn, null, true, year) : shortPeriod(s.startsOn, s.endsOn, year)}</span>
      </Link>
    </li>
  );
}

/** "12.3 ~ 1.13", 하루짜리는 "12.3". 올해가 아닌 날짜는 "2027.1.13"처럼 연도를 붙인다(두 자리 연도는 날짜로 안 읽혀서) */
function shortPeriod(startsOn: string, endsOn: string | null, year: string | undefined): string {
  const d = (x: string) => `${!year || x.slice(0, 4) === year ? "" : `${x.slice(0, 4)}.`}${Number(x.slice(5, 7))}.${Number(x.slice(8, 10))}`;
  return !endsOn || endsOn === startsOn ? d(startsOn) : `${d(startsOn)} ~ ${d(endsOn)}`;
}

function placeName(s: { kind: string; place?: { name: string } | null; placeText?: string | null }): string | null {
  return s.place?.name ?? s.placeText ?? (s.kind === "release" || s.kind === "preorder" ? "온라인" : null);
}

/** 사진 위 저장 아이콘: 저장 전은 흰 선, 저장하면 초록으로 채워진다 */
function PosterSave({ item }: { item: ScheduleCard }) {
  const saved = !!savedSchedules.useHas(item.id);
  const night = useNightAlertAsk();
  return (
    <>
    <button
      type="button"
      className={`${styles.posterSave} ${saved ? styles.posterSaved : ""}`}
      aria-pressed={saved}
      aria-label={saved ? `${item.title} 저장 풀기` : `${item.title} 저장`}
      onClick={() => {
        const now = savedSchedules.toggle({ id: item.id, href: item.href, title: item.title, startsOn: item.startsOn, endsOn: item.endsOn, startsAt: item.startsAt });
        if (now) {
          track({ kind: "save", scheduleId: item.id });
          night.ask(item.id, item.startsAt);
        }
      }}
    >
      <BookmarkIcon filled={saved} />
    </button>
    {night.dialog}
    </>
  );
}
