"use client";

// 일정 핵심 정보 줄: 왼쪽 아이콘 칸 + 정보. 강조는 기간 줄 하나만(emphasis).
// 지도·공지 줄은 글자에 밑줄과 ↗를 붙여 누르면 다른 곳으로 간다는 걸 알린다. 사이트 로고는 쓰지 않는다.
import type { ReactNode } from "react";
import { ExternalIcon } from "@/components/icons";
import type { Perk } from "@/lib/perks";
import { track } from "@/components/post/track";
import styles from "./schedule-facts.module.css";

type Props = {
  /** 왼쪽 칸 아이콘 */
  icon: ReactNode;
  main: ReactNode;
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

export function FactRow({ icon, main, emphasis = false, href, trackAs }: Props) {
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


/** 특전: 단계마다 "조건"(작은 회색 글자)과 "받는 것"을 나눠 보여 주고, 참고는 맨 아래 한 줄 */
export function PerkList({ perks, note }: { perks: Perk[]; note: string }) {
  return (
    <span className={styles.perks}>
      {perks.map((p, i) => (
        <span key={i} className={styles.perk}>
          {p.condition ? <span className={styles.perkCondition}>{p.condition}</span> : null}
          <span className={styles.perkReward}>{p.reward}</span>
        </span>
      ))}
      {note ? <span className={styles.perkNote}>※ {note}</span> : null}
    </span>
  );
}
