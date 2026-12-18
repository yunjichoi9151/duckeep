"use client";

// 일정 핵심 정보 줄: 왼쪽 작은 아이콘(첫 줄 높이에 맞춤) + 정보. 강조는 기간 줄 하나만(emphasis).
// 지도·공지 줄은 글자에 밑줄과 ↗를 붙여 누르면 다른 곳으로 간다는 걸 알린다. 사이트 로고는 쓰지 않는다.
import type { ReactNode } from "react";
import { ExternalIcon, GiftIcon, InfoIcon } from "@/components/icons";
import type { Perk } from "@/lib/perks";
import { track } from "@/components/post/track";
import styles from "./schedule-facts.module.css";

type Props = {
  /** 왼쪽 칸 아이콘 */
  icon: ReactNode;
  main: ReactNode;
  /** 회색 둘째 줄(예: 링크 주소의 사이트 이름) */
  sub?: ReactNode;
  /** 이 줄만 굵게(기간) */
  emphasis?: boolean;
  /** 줄 전체를 바깥 링크로 */
  href?: string;
  /** 링크를 눌렀을 때 셀 것 */
  trackAs?: { scheduleId: number; placeId?: number };
};

function Tile({ icon }: { icon: ReactNode }) {
  return (
    <span className={styles.tile} aria-hidden="true">
      {icon}
    </span>
  );
}

export function FactRow({ icon, main, sub, emphasis = false, href, trackAs }: Props) {
  const body = (
    <>
      <Tile icon={icon} />
      <span className={`${styles.main} ${emphasis ? styles.emphasis : ""}`}>
        {href ? (
          <span className={styles.linkText}>
            {main}
            <span className={styles.ext} aria-hidden="true">
              <ExternalIcon />
            </span>
          </span>
        ) : (
          main
        )}
        {sub ? <span className={styles.sub}>{sub}</span> : null}
      </span>
    </>
  );
  return (
    <li className={styles.row}>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.body} ${styles.link}`}
          onClick={() =>
            trackAs &&
            track(trackAs.placeId ? { kind: "route", placeId: trackAs.placeId, scheduleId: trackAs.scheduleId } : { kind: "click", scheduleId: trackAs.scheduleId })
          }
        >
          {body}
        </a>
      ) : (
        <div className={styles.body}>{body}</div>
      )}
    </li>
  );
}

export function FactList({ children }: { children: ReactNode }) {
  return <ul className={styles.list}>{children}</ul>;
}


/** 특전 상자: 제목 아래 "조건 | 받는 것" 두 칸 표. 조건이 없으면 받는 것만 한 줄을 다 쓴다. 참고는 맨 아래 */
export function PerkBox({ perks, note }: { perks: Perk[]; note: string }) {
  return (
    <section className={styles.perkBox} aria-labelledby="perk-title">
      <h2 id="perk-title" className={styles.perkTitle}>
        <GiftIcon />
        특전
      </h2>
      {perks.length ? (
        <dl className={styles.perkTable}>
          {perks.map((p, i) => (
            <div key={i} className={`${styles.perkRow} ${p.condition ? "" : styles.perkRowFull}`}>
              {p.condition ? <dt className={styles.perkCondition}>{p.condition}</dt> : null}
              <dd className={styles.perkReward}>{p.reward}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {note ? (
        <p className={styles.perkNote}>
          <span className={styles.perkNoteIcon} aria-hidden="true">
            <InfoIcon />
          </span>
          <span>{note}</span>
        </p>
      ) : null}
    </section>
  );
}
