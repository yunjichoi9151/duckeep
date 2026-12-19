"use client";

// 알림함 목록. 열면 안 읽은 알림을 읽음으로 바꾸고(머리글 종의 점도 지운다), 안 읽었던 것은 연한 초록 바탕으로 한 번 보여 준다.
// 이 기기에서 푸시를 받지 않고 있으면 위에 "이 기기에서도 바로 받기" 안내를 둔다.
import { useEffect, useState } from "react";
import Link from "next/link";
import { EmptyState, TextButton } from "@otbon/react";
import { BellIcon } from "@/components/icons";
import { browserClient } from "@/components/member/use-member";
import { usePushOn } from "@/lib/use-push-on";
import { INBOX_READ_EVENT } from "@/components/header-bell";
import styles from "./inbox.module.css";

type Item = { id: number; title: string; body: string; url: string; created_at: string; read_at: string | null };

export function Inbox({ items }: { items: Item[] }) {
  const pushOn = usePushOn();
  // 처음 열었을 때 안 읽었던 알림(읽음 처리 뒤에도 이번에는 강조해 둔다)
  const [unread] = useState(() => new Set(items.filter((i) => !i.read_at).map((i) => i.id)));

  useEffect(() => {
    if (!unread.size) return;
    browserClient()
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .in("id", [...unread])
      .then(() => window.dispatchEvent(new Event(INBOX_READ_EVENT)));
  }, [unread]);

  return (
    <>
      {pushOn === false ? (
        <div className={styles.nudge}>
          <BellIcon />
          <p>이 기기에서도 바로 받으려면 알림을 켜 주세요</p>
          <TextButton href="/notifications/settings" size="sm">
            켜기
          </TextButton>
        </div>
      ) : null}
      {items.length ? (
        <ul className={styles.list}>
          {items.map((n) => (
            <li key={n.id}>
              <Link href={n.url} className={`${styles.item} ${unread.has(n.id) ? styles.unread : ""}`}>
                <span className={styles.icon} aria-hidden="true">
                  <BellIcon />
                </span>
                <span className={styles.text}>
                  <span className={styles.top}>
                    <span className={styles.title}>{n.title}</span>
                    <time className={styles.time} dateTime={n.created_at} suppressHydrationWarning>
                      {ago(n.created_at)}
                    </time>
                  </span>
                  {n.body ? <NoteBody body={n.body} /> : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="아직 받은 알림이 없어요" description="관심 작품에 새 일정이 올라오거나, 저장한 일정이 열리는 날 여기에 알려 드려요." />
      )}
    </>
  );
}

function ago(iso: string): string {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "방금";
  if (min < 60) return `${min}분 전`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}시간 전`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}일 전`;
  return new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", timeZone: "Asia/Seoul" }).format(new Date(iso));
}

// 알림 한 줄 읽기: "14:00 [판매 시작] 제목". 예전 알림("· 00:41 제목", "· 오픈 제목", "제목 · 14:15")도 같은 모양으로 맞춰 그린다.
const LEGACY = ["3일 뒤 마감", "마지막 날", "오픈", "오늘"];
function parseLine(raw: string): { time: string | null; badge: string | null; text: string } {
  let text = raw.replace(/^·\s*/, "");
  let time: string | null = null;
  let badge: string | null = null;
  const lead = /^(\d{1,2}:\d{2})\s+/.exec(text);
  if (lead) {
    time = lead[1];
    text = text.slice(lead[0].length);
  }
  const b = /^\[([^\]]{1,12})\]\s*/.exec(text);
  if (b) {
    badge = b[1];
    text = text.slice(b[0].length);
  } else {
    const word = LEGACY.find((w) => text.startsWith(`${w} `));
    if (word) {
      badge = word;
      text = text.slice(word.length + 1);
    }
  }
  const tail = /\s·\s(\d{1,2}:\d{2})$/.exec(text);
  if (!time && tail) {
    time = tail[1];
    text = text.slice(0, tail.index);
  }
  return { time, badge, text };
}

/** 알림 본문. 줄마다 [시각(초록 칩)] [배지] 제목 */
function NoteBody({ body }: { body: string }) {
  return (
    <span className={styles.body}>
      {body.split("\n").map((raw, i) => {
        const { time, badge, text } = parseLine(raw);
        return (
          <span key={i} className={styles.line}>
            {time ? <span className={styles.time24}>{time}</span> : null}
            {badge ? <span className={styles.badge}>{badge}</span> : null}
            <span className={styles.lineText}>{text}</span>
          </span>
        );
      })}
    </span>
  );
}
