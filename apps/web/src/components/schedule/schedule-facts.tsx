"use client";

// 일정 핵심 정보 줄: 왼쪽 아이콘 칸 + 굵은 첫 줄 + 회색 둘째 줄.
// 지도·공지 줄은 줄 전체가 링크다(따로 버튼을 두지 않는다). 사이트 로고 대신 직접 그린 아이콘만 쓴다.
import type { ReactNode } from "react";
import { toast } from "@otbon/react";
import { ChevronRightIcon } from "@/components/icons";
import { track } from "@/components/post/track";
import styles from "./schedule-facts.module.css";

type Props = {
  /** 왼쪽 칸: 아이콘, 또는 날짜 칸이면 { month, day } */
  icon: ReactNode | { month: string; day: string };
  main: ReactNode;
  sub?: ReactNode;
  /** 줄 전체를 바깥 링크로 */
  href?: string;
  /** 링크를 눌렀을 때 셀 것 */
  trackAs?: { scheduleId: number; placeId?: number };
  /** 오른쪽 끝(주소 복사 등). 링크 줄 밖에 둔다 */
  aside?: ReactNode;
};

function Tile({ icon }: { icon: Props["icon"] }) {
  if (icon && typeof icon === "object" && "month" in icon) {
    return (
      <span className={`${styles.tile} ${styles.dateTile}`} aria-hidden="true">
        <span className={styles.month}>{icon.month}</span>
        <span className={styles.day}>{icon.day}</span>
      </span>
    );
  }
  return (
    <span className={styles.tile} aria-hidden="true">
      {icon as ReactNode}
    </span>
  );
}

export function FactRow({ icon, main, sub, href, trackAs, aside }: Props) {
  const body = (
    <>
      <Tile icon={icon} />
      <span className={styles.text}>
        <span className={styles.main}>{main}</span>
        {sub ? <span className={styles.sub}>{sub}</span> : null}
      </span>
      {href ? (
        <span className={styles.chevron} aria-hidden="true">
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
      {aside ? <span className={styles.aside}>{aside}</span> : null}
    </li>
  );
}

export function FactList({ children }: { children: ReactNode }) {
  return <ul className={styles.list}>{children}</ul>;
}

/** 주소 복사 글자 버튼 */
export function CopyAddress({ address }: { address: string }) {
  return (
    <button
      type="button"
      className={styles.copy}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(address);
          toast.show({ message: "주소를 복사했어요", icon: "success" });
        } catch {
          toast.show({ message: "복사하지 못했어요", icon: "error" });
        }
      }}
    >
      주소 복사
    </button>
  );
}
