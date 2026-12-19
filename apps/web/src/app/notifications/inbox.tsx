"use client";

// 알림함 목록. 열면 안 읽은 알림을 읽음으로 바꾸고(머리글 종의 점도 지운다), 안 읽었던 것은 연한 초록 바탕으로 한 번 보여 준다.
// 위 탭으로 종류별(곧 시작 · 오늘 일정 · 새 일정)로 거른다. 줄마다 일정으로 바로 가고, 왜 받았는지(저장한 일정 / 관심 작품)를 작게 적는다.
// 알림에 나온 일정이 지워지거나 숨겨지면 그 줄은 "내려간 일정"으로 흐리게 두고 누를 수 없게 한다.
// 이 기기에서 푸시를 받지 않고 있으면 위에 "이 기기에서도 바로 받기" 안내를 둔다.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { EmptyState, SegmentedControl, TextButton } from "@otbon/react";
import { BellIcon } from "@/components/icons";
import { browserClient } from "@/components/member/use-member";
import { usePushOn } from "@/lib/use-push-on";
import { INBOX_READ_EVENT } from "@/components/header-bell";
import { reasonOf, type NoteKind, type NoteLine } from "@/lib/notification-lines";
import styles from "./inbox.module.css";

type Item = {
  id: number;
  title: string;
  body: string;
  url: string;
  created_at: string;
  read_at: string | null;
  kind: NoteKind;
  lines: NoteLine[];
};

type Tab = "all" | "soon" | "briefing" | "fresh" | "reaction" | "operator";
const TAB_LABEL: Record<Tab, string> = { all: "전체", soon: "곧 시작", briefing: "오늘 일정", fresh: "새 일정", reaction: "깃털", operator: "운영" };
const EMPTY_TEXT: Record<Exclude<Tab, "all">, string> = {
  soon: "시작 10분 전에 받은 알림이 여기 모여요",
  briefing: "아침 9시에 받은 오늘의 일정이 여기 모여요",
  fresh: "관심 작품에 새로 올라온 일정 알림이 여기 모여요",
  reaction: "내가 올린 글에 저장·좋아요가 오면 여기 모여요",
  operator: "새 문의·신고 알림이 여기 모여요",
};
/** 한 알림에서 바로 보여 줄 줄 수(나머지는 "외 n개") */
const SHOWN_LINES = 8;

export function Inbox({ items, titles }: { items: Item[]; titles: Record<number, string> }) {
  const pushOn = usePushOn();
  const [tab, setTab] = useState<Tab>("all");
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

  const tabs = useMemo(() => {
    const list: Tab[] = ["all", "soon", "briefing", "fresh"];
    if (items.some((i) => i.kind === "reaction")) list.push("reaction");
    if (items.some((i) => i.kind === "operator")) list.push("operator");
    return list.map((id) => ({ id, label: TAB_LABEL[id] }));
  }, [items]);
  const shown = tab === "all" ? items : items.filter((i) => i.kind === tab);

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
        <>
          <SegmentedControl label="알림 종류" items={tabs} value={tab} onChange={(v) => setTab(v as Tab)} size="sm" isFitContent />
          {shown.length ? (
            <ul className={styles.list}>
              {shown.map((n) => (
                <li key={n.id} className={`${styles.item} ${unread.has(n.id) ? styles.unread : ""}`}>
                  <span className={styles.icon} aria-hidden="true">
                    <BellIcon />
                  </span>
                  <span className={styles.text}>
                    <span className={styles.top}>
                      <Link href={n.url} className={styles.title}>
                        {n.title}
                      </Link>
                      <time className={styles.time} dateTime={n.created_at} suppressHydrationWarning>
                        {ago(n.created_at)}
                      </time>
                    </span>
                    {n.lines.length ? (
                      <NoteLines lines={n.lines} titles={titles} moreHref={n.url} />
                    ) : n.body ? (
                      <Link href={n.url} className={styles.legacy}>
                        <NoteBody body={n.body} />
                      </Link>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.tabEmpty}>{EMPTY_TEXT[tab as Exclude<Tab, "all">]}</p>
          )}
        </>
      ) : (
        <EmptyState title="아직 받은 알림이 없어요" description="관심 작품에 새 일정이 올라오거나, 저장한 일정이 열리는 날 여기에 알려 드려요." />
      )}
    </>
  );
}

/** 일정 줄: [시각][배지] 제목 + 받은 이유. 내려간 일정은 흐리게, 누를 수 없게 */
function NoteLines({ lines, titles, moreHref }: { lines: NoteLine[]; titles: Record<number, string>; moreHref: string }) {
  const rest = lines.length - SHOWN_LINES;
  return (
    <span className={styles.body}>
      {lines.slice(0, SHOWN_LINES).map((l) => {
        const now = titles[l.id];
        const gone = now === undefined;
        const reason = reasonOf(l);
        const inner = (
          <>
            <span className={styles.line}>
              {l.time ? <span className={styles.time24}>{l.time}</span> : null}
              {l.badge ? <span className={styles.badge}>{l.badge}</span> : null}
              <span className={styles.lineText}>{gone ? l.title : now}</span>
            </span>
            {gone ? <span className={styles.reason}>내려간 일정이에요</span> : reason ? <span className={styles.reason}>{reason}</span> : null}
          </>
        );
        return gone ? (
          <span key={l.id} className={`${styles.row} ${styles.gone}`}>
            {inner}
          </span>
        ) : (
          <Link key={l.id} href={`/schedule/${l.id}`} className={styles.row}>
            {inner}
          </Link>
        );
      })}
      {rest > 0 ? (
        <Link href={moreHref} className={styles.more}>
          외 {rest}개
        </Link>
      ) : null}
    </span>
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
