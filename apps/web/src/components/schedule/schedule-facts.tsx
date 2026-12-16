"use client";

// 일정 핵심 정보 줄: 왼쪽 아이콘 칸 + 한 줄 정보. 강조는 기간 줄 하나만(emphasis).
// 지도·공지 줄은 줄 전체가 링크이고, 오른쪽 초록 글자("지도 보기")로 어디로 가는지 알린다. 사이트 로고는 쓰지 않는다.
import type { ReactNode } from "react";
import { ChevronRightIcon } from "@/components/icons";
import { track } from "@/components/post/track";
import styles from "./schedule-facts.module.css";

type Props = {
  /** 왼쪽 칸 아이콘 */
  icon: ReactNode;
  main: ReactNode;
  /** 이 줄만 굵게(기간) */
  emphasis?: boolean;
  /** 링크 줄 오른쪽 초록 글자(예: "지도 보기") */
  action?: string;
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

export function FactRow({ icon, main, emphasis = false, action, href, trackAs }: Props) {
  const body = (
    <>
      <Tile icon={icon} />
      <span className={`${styles.main} ${emphasis ? styles.emphasis : ""}`}>{main}</span>
      {href ? (
        <span className={styles.action}>
          {action}
          <ChevronRightIcon />
        </span>
      ) : null}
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

