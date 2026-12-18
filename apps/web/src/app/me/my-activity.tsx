"use client";

// 내 정보 오른쪽: 내가 올린 것. 탭(일정 · 굿즈 자랑 · 추천템) 아래 사진 격자.
// 탭마다 오른쪽 위에 올리기 링크. 비공개·가려진 글은 사진 위에 표시한다.
import Link from "next/link";
import { EmptyState, TabPanel, Tabs, TextButton } from "@otbon/react";
import { CalendarIcon, PlusIcon } from "@/components/icons";
import { keepNumbers } from "@/lib/text";
import styles from "./my-activity.module.css";

export type MySchedule = { id: number; href: string; title: string; period: string; thumbUrl: string | null; state: "hidden" | "private" | null };
export type MyBrag = { id: number; href: string; photoUrl: string; name: string | null; priceText: string | null; hidden: boolean };

const STATE_LABEL = { hidden: "신고로 가려짐", private: "비공개" } as const;

export function MyActivity({ schedules, brags, picks, canPost }: { schedules: MySchedule[]; brags: MyBrag[]; picks: MyBrag[]; canPost: boolean }) {
  const first = schedules.length ? "schedules" : brags.length ? "brags" : picks.length ? "picks" : "schedules";
  const head = (title: string, count: number, href: string, action: string) => (
    <div className={styles.head}>
      <p className={styles.count}>
        {title} <b>{count}</b>
      </p>
      {canPost ? (
        <TextButton href={href} size="sm" iconStart={<PlusIcon />}>
          {action}
        </TextButton>
      ) : null}
    </div>
  );

  return (
    <Tabs
      items={[
        { id: "schedules", label: "일정", count: schedules.length },
        { id: "brags", label: "굿즈 자랑", count: brags.length },
        { id: "picks", label: "추천템", count: picks.length },
      ]}
      defaultSelectedId={first}
      accessibilityLabel="내가 올린 것"
    >
      <TabPanel id="schedules">
        {head("올린 일정", schedules.length, "/schedule/new", "일정 올리기")}
        {schedules.length ? (
          <ul className={styles.posterGrid}>
            {schedules.map((s) => (
              <li key={s.id}>
                <Link href={s.href} className={styles.card}>
                  <span className={styles.poster}>
                    {s.thumbUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.thumbUrl} alt="" loading="lazy" />
                    ) : (
                      <span className={styles.noPhoto} aria-hidden="true">
                        <CalendarIcon />
                      </span>
                    )}
                    {s.state ? <span className={styles.state}>{STATE_LABEL[s.state]}</span> : null}
                  </span>
                  <span className={styles.title}>{keepNumbers(s.title)}</span>
                  <span className={styles.meta}>{s.period}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="아직 올린 일정이 없어요" description="생일카페·팝업·콜라보 일정을 알고 있다면 올려 주세요." />
        )}
      </TabPanel>
      <TabPanel id="brags">
        {head("굿즈 자랑", brags.length, "/goods/new", "자랑하기")}
        {brags.length ? <PhotoGrid items={brags} /> : <EmptyState title="아직 올린 자랑이 없어요" description="장식장·최애 굿즈 사진을 올려 보세요." />}
      </TabPanel>
      <TabPanel id="picks">
        {head("추천템", picks.length, "/recommend/new", "추천템 올리기")}
        {picks.length ? (
          <PhotoGrid items={picks} withName />
        ) : (
          <EmptyState title="아직 올린 추천템이 없어요" description="직접 써 보고 좋았던 진열·수납·꾸미기·외출템을 알려 주세요." />
        )}
      </TabPanel>
    </Tabs>
  );
}

function PhotoGrid({ items, withName = false }: { items: MyBrag[]; withName?: boolean }) {
  return (
    <ul className={styles.photoGrid}>
      {items.map((b) => (
        <li key={b.id}>
          <Link href={b.href} className={styles.card} aria-label={withName ? undefined : b.hidden ? "신고로 가려진 자랑글" : "내 자랑글"}>
            <span className={styles.square}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.photoUrl} alt="" loading="lazy" />
              {b.hidden ? <span className={styles.state}>{STATE_LABEL.hidden}</span> : null}
            </span>
            {withName ? (
              <>
                <span className={styles.title}>{b.name}</span>
                {b.priceText ? <span className={styles.price}>{b.priceText}</span> : null}
              </>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
