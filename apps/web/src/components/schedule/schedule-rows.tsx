"use client";

// 일정 목록 줄: 포스터(72×96) · 상태 배지 · 제목(16/22) · 장소 / 기간(각 한 줄)
import Link from "next/link";
import { formatPeriod } from "@duckeep/shared";
import type { ScheduleCard } from "@/lib/content";
import { keepNumbers } from "@/lib/text";
import { CalendarIcon } from "@/components/icons";
import { ScheduleBadges } from "./schedule-badges";
import styles from "./schedule-browser.module.css";

export function ScheduleRows({ items }: { items: ScheduleCard[] }) {
  return (
    <ul className={styles.rows}>
      {items.map((s) => {
        const where = s.place ? s.place.name : s.kind === "release" || s.kind === "preorder" ? "온라인" : null;
        return (
          <li key={s.id}>
            <Link href={s.href} className={styles.row}>
              {s.thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.thumbUrl} alt="" loading="lazy" className={styles.rowPhoto} />
              ) : (
                <span className={styles.rowPhotoEmpty} aria-hidden="true">
                  <CalendarIcon />
                </span>
              )}
              <span className={styles.rowText}>
                <span className={styles.rowBadges}>
                  <ScheduleBadges startsOn={s.startsOn} endsOn={s.endsOn} />
                </span>
                <span className={styles.rowTitle}>{keepNumbers(s.title)}</span>
                {/* 홈 포스터와 같은 규칙: 장소(진한 회색) / 기간(연한 회색) 두 줄 */}
                <span className={styles.rowMetaBlock}>
                  {where ? <span className={styles.rowPlace}>{where}</span> : null}
                  <span className={styles.rowPeriod}>
                    {formatPeriod(s.startsOn, s.endsOn)}
                    {s.startsAt ? ` ${s.startsAt.slice(0, 5)}` : ""}
                  </span>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
