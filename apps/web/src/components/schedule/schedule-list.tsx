"use client";

// 일정 목록 한 묶음. 상태(D-2·진행 중·종료)는 오늘 날짜로 브라우저에서 계산한다.
import { List, ListItem } from "@otbon/react";
import { formatPeriodTime, SCHEDULE_KIND_LABEL } from "@duckeep/shared";
import type { ScheduleCard } from "@/lib/content";
import { CalendarIcon } from "@/components/icons";
import { ScheduleBadges } from "./schedule-badges";
import { keepNumbers } from "@/lib/text";
import { useSeoulToday } from "@/lib/use-seoul-today";
import styles from "./schedule.module.css";

export function ScheduleList({ items, label }: { items: ScheduleCard[]; label: string }) {
  const year = useSeoulToday()?.slice(0, 4);
  return (
    <List aria-label={label}>
      {items.map((s) => {
        const where = s.place ? s.place.name : (s.placeText ?? (s.kind === "release" || s.kind === "preorder" ? "온라인" : null));
        return (
          <ListItem
            key={s.id}
            href={s.href}
            start={
              s.thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.thumbUrl} alt="" className={styles.thumb} loading="lazy" />
              ) : (
                <span className={styles.thumbEmpty} aria-hidden="true">
                  <CalendarIcon />
                </span>
              )
            }
            title={keepNumbers(s.title)}
            description={[
              `${SCHEDULE_KIND_LABEL[s.kind]} · ${formatPeriodTime(s.startsOn, s.endsOn, s.startsAt, s.monthOnly, year)}`,
              [where, ...s.tags.filter((t) => t.kind !== "brand").map((t) => `#${t.name}`)].filter(Boolean).join(" · "),
            ]
              .filter(Boolean)
              .join("\n")}
            descriptionLines={2}
            end={<ScheduleBadges startsOn={s.startsOn} endsOn={s.endsOn} kind={s.kind} monthOnly={s.monthOnly} />}
          />
        );
      })}
    </List>
  );
}
