"use client";

// 홈의 "지금 갈 수 있는 곳" 줄. 진행 중이거나 2주 안에 시작하는 팝업·전시만 옆으로 넘겨 본다.
// 날마다 바뀌어서 브라우저에서 오늘 날짜로 고른다(서버에서 그릴 때는 비어 있다).
import { Badge, Card, TextButton, CardBody, CardMeta, CardTitle } from "@otbon/react";
import { formatDay, periodStatus, PLACE_KIND_LABEL } from "@duckeep/shared";
import type { MapPlace } from "@/lib/content";
import { useSeoulToday } from "@/lib/use-seoul-today";
import styles from "./now-on.module.css";

const SOON_DAYS = 14;

export function NowOn({ places }: { places: MapPlace[] }) {
  const today = useSeoulToday();
  if (!today) return null;

  const picked = places
    .flatMap((p) => {
      const status = periodStatus(p.startsOn, p.endsOn, today);
      if (!status || status.state === "ended") return [];
      if (status.state === "upcoming" && Number(status.label.slice(2)) > SOON_DAYS) return [];
      return [{ place: p, status }];
    })
    .sort((a, b) => {
      // 진행 중 먼저(끝나는 날이 가까운 순), 그다음 곧 시작(시작이 가까운 순)
      if (a.status.state !== b.status.state) return a.status.state === "ongoing" ? -1 : 1;
      const key = (x: typeof a) => (x.status.state === "ongoing" ? x.place.endsOn : x.place.startsOn) ?? "9999";
      return key(a).localeCompare(key(b));
    })
    .slice(0, 10);

  if (!picked.length) return null;

  return (
    <section className={styles.section} aria-labelledby="now-on-title">
      <div className={styles.head}>
        <h2 id="now-on-title" className={styles.title}>
          지금 갈 수 있는 곳
        </h2>
        <TextButton href="/map" variant="neutral" size="sm">
          지도로 보기
        </TextButton>
      </div>
      <ul className={styles.row}>
        {picked.map(({ place, status }) => {
          const href = place.posts[0]?.href ?? "/map";
          const period = `${formatDay(place.startsOn) ?? ""} ~ ${formatDay(place.endsOn) ?? ""}`;
          return (
            <Card key={place.id} as="li" variant="elevated" padding="md" href={href} className={styles.item}>
              <CardBody>
                <span className={styles.badges}>
                  <Badge tone={status.state === "ongoing" ? "success" : "info"}>{status.label}</Badge>
                  <span className={styles.kind}>{PLACE_KIND_LABEL[place.kind]}</span>
                </span>
                <CardTitle level={3}>{place.name}</CardTitle>
                <CardMeta>{period}</CardMeta>
              </CardBody>
            </Card>
          );
        })}
      </ul>
    </section>
  );
}
