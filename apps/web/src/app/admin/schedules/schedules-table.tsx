"use client";

// 일정 목록 표: 탭(진행 중·예정 · 지난 · 숨김 · 회원이 올린) + 제목·태그 찾기. 줄을 누르면 고치기 화면.
// 게시물 표와 같은 모양(posts-table.module.css)을 쓴다.
import { useMemo, useState } from "react";
import Link from "next/link";
import { formatPeriod } from "@duckeep/shared";
import { useSeoulToday } from "@/lib/use-seoul-today";
import styles from "../posts/posts-table.module.css";

export type ScheduleRowView = {
  id: number;
  title: string;
  kindLabel: string;
  startsOn: string;
  /** 날짜가 월까지만 정해진 판매 */
  monthOnly?: boolean;
  endsOn: string | null;
  place: string | null;
  tags: string[];
  thumbUrl: string | null;
  hidden: boolean;
  byMember: boolean;
  past: boolean;
};

type Tab = "now" | "past" | "hidden" | "member" | "all";
const TABS: { id: Tab; label: string }[] = [
  { id: "now", label: "진행 중·예정" },
  { id: "past", label: "지난" },
  { id: "hidden", label: "숨김" },
  { id: "member", label: "회원이 올린" },
  { id: "all", label: "전체" },
];
const inTab = (r: ScheduleRowView, t: Tab) =>
  t === "all" ? true : t === "hidden" ? r.hidden : t === "member" ? r.byMember : t === "past" ? r.past && !r.hidden : !r.past && !r.hidden;

export function SchedulesTable({ rows }: { rows: ScheduleRowView[] }) {
  const year = useSeoulToday()?.slice(0, 4);
  const [tab, setTab] = useState<Tab>("now");
  const [q, setQ] = useState("");
  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.id, rows.filter((r) => inTab(r, t.id)).length])), [rows]);
  const query = q.trim().toLowerCase();
  const shown = rows
    .filter((r) => inTab(r, tab))
    .filter((r) => !query || r.title.toLowerCase().includes(query) || r.tags.some((t) => t.toLowerCase().includes(query)))
    // 진행 중·예정은 가까운 것부터, 나머지는 최근 것부터
    .sort((a, b) => (tab === "now" ? a.startsOn.localeCompare(b.startsOn) : b.startsOn.localeCompare(a.startsOn)));

  return (
    <div className={styles.wrap}>
      <div className={styles.tabs} role="tablist" aria-label="일정 묶음">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={styles.tab} onClick={() => setTab(t.id)}>
            {t.label}
            <span className={styles.tabCount}>{counts[t.id] ?? 0}</span>
          </button>
        ))}
      </div>
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4-4" />
          </svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="제목·태그로 찾기" aria-label="제목·태그로 찾기" />
        </label>
        <span className={styles.caption}>{tab === "now" ? "가까운 날짜순" : "최근 날짜순"}</span>
      </div>
      <div className={styles.card}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">일정</th>
              <th scope="col" className={styles.hideSm}>
                종류
              </th>
              <th scope="col" className={styles.hideSm}>
                기간
              </th>
              <th scope="col" className={styles.hideSm}>
                장소
              </th>
              <th scope="col" className={styles.hideSm}>
                올린 사람
              </th>
              <th scope="col">공개</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link href={`/admin/schedules/${r.id}`} className={styles.title}>
                    {r.thumbUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.thumbUrl} alt="" className={styles.thumb} />
                    ) : (
                      <span className={styles.thumb} />
                    )}
                    <span className={styles.titleText}>
                      <span className={styles.titleLine}>{r.title}</span>
                      {r.tags.length ? <span className={`${styles.rowTags} ${styles.hideSm}`}>{r.tags.map((t) => `#${t}`).join(" ")}</span> : null}
                      <span className={`${styles.rowTags} ${styles.showSm}`}>{formatPeriod(r.startsOn, r.endsOn, r.monthOnly, year)}</span>
                    </span>
                  </Link>
                </td>
                <td className={`${styles.sub} ${styles.hideSm}`}>{r.kindLabel}</td>
                <td className={`${styles.sub} ${styles.nowrap} ${styles.hideSm}`}>{formatPeriod(r.startsOn, r.endsOn, r.monthOnly, year)}</td>
                <td className={`${styles.sub} ${styles.hideSm} ${styles.clip}`}>{r.place ?? "온라인"}</td>
                <td className={`${styles.sub} ${styles.hideSm}`}>{r.byMember ? "회원" : "운영자"}</td>
                <td>
                  <span className={`${styles.badge} ${r.hidden ? styles.hidden : styles.published}`}>{r.hidden ? "숨김" : "공개"}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length ? null : <p className={styles.empty}>맞는 일정이 없어요</p>}
      </div>
    </div>
  );
}
