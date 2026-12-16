"use client";

// 일정 목록 줄: 포스터(72×96) · 상태 배지 · 종류 · 제목(16/22) · 기간·장소(14/19)
import Link from "next/link";
import { formatPeriod, SCHEDULE_KIND_LABEL, scheduleKindGroup } from "@duckeep/shared";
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
                  <span className={styles.rowKind}>{SCHEDULE_KIND_LABEL[scheduleKindGroup(s.kind)]}</span>
                </span>
                <span className={styles.rowTitle}>{keepNumbers(s.title)}</span>
                <span className={styles.rowMeta}>
                  {[`${formatPeriod(s.startsOn, s.endsOn)}${s.startsAt ? ` ${s.startsAt}` : ""}`, where].filter(Boolean).join(" · ")}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
