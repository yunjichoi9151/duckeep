"use client";

// 일정 목록 줄: 포스터(72×96) · 상태 배지 · 제목(16/22) · 핀+장소 / 달력+기간(각 한 줄)
// compact(일정 페이지): 포스터를 작게(56×72), 장소·기간을 한 줄로 — 한 화면에 더 많이 보이게
import Link from "next/link";
import { formatPeriodTime } from "@duckeep/shared";
import type { ScheduleCard } from "@/lib/content";
import { keepNumbers } from "@/lib/text";
import { BagIcon, CalendarIcon, MapPinIcon } from "@/components/icons";
import { ScheduleBadges } from "./schedule-badges";
import { useSeoulToday } from "@/lib/use-seoul-today";
import styles from "./schedule-browser.module.css";

export function ScheduleRows({ items, compact = false }: { items: ScheduleCard[]; compact?: boolean }) {
  // 올해가 아닌 날짜에만 연도를 붙인다(올해는 브라우저에서 안다. 서버에서 미리 그릴 때는 연도 없이)
  const year = useSeoulToday()?.slice(0, 4);
  return (
    <ul className={`${styles.rows} ${compact ? styles.compact : ""}`}>
      {items.map((s) => {
        const where = s.place ? s.place.name : (s.placeText ?? (s.kind === "release" || s.kind === "preorder" ? "온라인" : null));
        return (
          <li key={s.id}>
            <Link href={s.href} className={styles.row}>
              {s.thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.thumbUrl} alt="" loading="lazy" className={styles.rowPhoto} />
              ) : (
                <span className={styles.rowPhotoEmpty} aria-hidden="true">
                  {s.kind === "release" || s.kind === "preorder" ? <BagIcon /> : <CalendarIcon />}
                </span>
              )}
              <span className={styles.rowText}>
                <span className={styles.rowBadges}>
                  <ScheduleBadges startsOn={s.startsOn} endsOn={s.endsOn} kind={s.kind} monthOnly={s.monthOnly} />
                </span>
                <span className={styles.rowTitle}>{keepNumbers(s.title)}</span>
                {compact ? (
                  // 한 줄: 장소가 길면 장소만 줄이고 날짜·시각은 끝까지 보인다
                  <span className={`${styles.rowPeriod} ${styles.rowOneLine}`}>
                    {where ? (
                      <>
                        <span className={styles.rowWhere}>{where}</span>
                        <span aria-hidden="true">·</span>
                      </>
                    ) : null}
                    <span className={styles.rowWhen}>{formatPeriodTime(s.startsOn, s.endsOn, s.startsAt, s.monthOnly, year)}</span>
                  </span>
                ) : (
                /* 홈 포스터와 같은 규칙: 장소(진한 회색) / 기간(연한 회색) 두 줄 */
                <span className={styles.rowMetaBlock}>
                  {where ? (
                    <span className={styles.rowPlace}>
                      <MapPinIcon />
                      <span>{where}</span>
                    </span>
                  ) : null}
                  <span className={styles.rowPeriod}>
                    <CalendarIcon />
                    <span>
                      {formatPeriodTime(s.startsOn, s.endsOn, s.startsAt, s.monthOnly, year)}
                    </span>
                  </span>
                </span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
