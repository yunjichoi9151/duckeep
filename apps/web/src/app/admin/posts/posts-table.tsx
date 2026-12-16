"use client";

// 게시물 목록 표: 상태 탭(전체·공개·예약·초안·숨김) + 제목 찾기. 줄을 누르면 고치기 화면
import { useMemo, useState } from "react";
import Link from "next/link";
import type { AdminPostRow } from "@/lib/admin-data";
import { STATUS_LABEL, type ViewStatus } from "./status";
import styles from "./posts-table.module.css";

const TABS: ("all" | ViewStatus)[] = ["all", "published", "scheduled", "draft", "hidden"];
const day = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit" });
const shortDay = (iso: string) => day.format(new Date(iso)).replace(/\s/g, "").replace(/\.$/, "");

export function PostsTable({ posts }: { posts: AdminPostRow[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("all");
  const [q, setQ] = useState("");
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: posts.length };
    for (const p of posts) c[p.status] = (c[p.status] ?? 0) + 1;
    return c;
  }, [posts]);
  const shown = posts
    .filter((p) => tab === "all" || p.status === tab)
    .filter((p) => !q.trim() || p.title.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div className={styles.wrap}>
      <div className={styles.tabs} role="tablist" aria-label="상태">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} className={styles.tab} onClick={() => setTab(t)}>
            {t === "all" ? "전체" : STATUS_LABEL[t]}
            <span className={styles.tabCount}>{counts[t] ?? 0}</span>
          </button>
        ))}
      </div>
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4-4" />
          </svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="제목으로 찾기" aria-label="제목으로 찾기" />
        </label>
        <span className={styles.caption}>최근 수정순</span>
      </div>
      <div className={styles.card}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">게시물</th>
              <th scope="col" className={styles.hideSm}>
                시리즈
              </th>
              <th scope="col" className={`${styles.num} ${styles.hideSm}`}>
                아이템
              </th>
              <th scope="col">상태</th>
              <th scope="col" className={`${styles.num} ${styles.hideSm}`}>
                수정일
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/admin/posts/${p.id}`} className={styles.title}>
                    {p.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.coverUrl} alt="" className={styles.thumb} />
                    ) : (
                      <span className={styles.thumb} />
                    )}
                    <span className={styles.titleText}>{p.title}</span>
                  </Link>
                </td>
                <td className={`${styles.sub} ${styles.hideSm}`}>{p.label}</td>
                <td className={`${styles.num} ${styles.hideSm}`}>{p.itemCount}</td>
                <td>
                  <span className={`${styles.badge} ${styles[p.status]}`}>{STATUS_LABEL[p.status]}</span>
                </td>
                <td className={`${styles.num} ${styles.sub} ${styles.hideSm}`}>{shortDay(p.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length ? null : <p className={styles.empty}>맞는 게시물이 없어요</p>}
      </div>
    </div>
  );
}
