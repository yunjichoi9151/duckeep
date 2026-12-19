"use client";

// 회원 표: 탭(전체 · 정지) + 활동명·스레드 아이디 찾기. 활동명을 누르면 그 회원의 덕킵 프로필을 새 탭으로 연다.
import { useState, useTransition } from "react";
import Link from "next/link";
import { Button, Dialog, toast } from "@otbon/react";
import type { AdminMember } from "@/lib/admin-data";
import { setMemberBan } from "../reports/actions";
import styles from "../posts/posts-table.module.css";
import own from "./members-table.module.css";

const day = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "2-digit", month: "2-digit", day: "2-digit" });
const fmt = (iso: string | null) => (iso ? day.format(new Date(iso)).replace(/\s/g, "").replace(/\.$/, "") : "—");
const LOGIN: Record<string, string> = { kakao: "카카오", naver: "네이버" };

export function MembersTable({ members }: { members: AdminMember[] }) {
  const [tab, setTab] = useState<"all" | "banned">("all");
  const [q, setQ] = useState("");
  const [target, setTarget] = useState<AdminMember | null>(null);
  const [pending, start] = useTransition();
  const query = q.trim().toLowerCase();
  const shown = members
    .filter((m) => tab === "all" || m.banned)
    .filter((m) => !query || m.nickname.toLowerCase().includes(query) || (m.threads ?? "").includes(query));

  return (
    <div className={styles.wrap}>
      <div className={styles.tabs} role="tablist" aria-label="회원 묶음">
        {(
          [
            ["all", "전체", members.length],
            ["banned", "정지", members.filter((m) => m.banned).length],
          ] as const
        ).map(([id, label, n]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={styles.tab} onClick={() => setTab(id)}>
            {label}
            <span className={styles.tabCount}>{n}</span>
          </button>
        ))}
      </div>
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4-4" />
          </svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="활동명·스레드 아이디로 찾기" aria-label="활동명·스레드 아이디로 찾기" />
        </label>
        <span className={styles.caption}>최근 가입순</span>
      </div>
      <div className={styles.card}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">회원</th>
              <th scope="col" className={styles.hideSm}>
                로그인
              </th>
              <th scope="col" className={`${styles.num} ${styles.hideSm}`}>
                가입
              </th>
              <th scope="col" className={`${styles.num} ${styles.hideSm}`}>
                마지막 로그인
              </th>
              <th scope="col" className={styles.hideSm}>
                올린 것
              </th>
              <th scope="col">상태</th>
              <th scope="col" className={own.actions}>
                <span className="sr-only">관리</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((m) => (
              <tr key={m.id}>
                <td>
                  <Link href={`/members/${m.id}`} target="_blank" className={styles.title}>
                    <span className={styles.titleText}>
                      <span className={styles.titleLine}>{m.threads ? `@${m.threads} ✓` : m.nickname}</span>
                      {m.threads ? <span className={styles.rowTags}>활동명 {m.nickname}</span> : null}
                      <span className={`${styles.rowTags} ${styles.showSm}`}>가입 {fmt(m.joinedAt)} · 일정 {m.schedules} · 자랑 {m.brags}</span>
                    </span>
                  </Link>
                </td>
                <td className={`${styles.sub} ${styles.hideSm}`}>{m.login ? (LOGIN[m.login] ?? m.login) : "—"}</td>
                <td className={`${styles.num} ${styles.sub} ${styles.hideSm}`}>{fmt(m.joinedAt)}</td>
                <td className={`${styles.num} ${styles.sub} ${styles.hideSm}`}>{fmt(m.lastSignInAt)}</td>
                <td className={`${styles.sub} ${styles.hideSm} ${styles.nowrap}`}>
                  일정 {m.schedules} · 자랑 {m.brags} · 소식 {m.notes}
                </td>
                <td className={styles.nowrap}>
                  {m.operator ? (
                    <span className={`${styles.badge} ${styles.published}`}>운영자</span>
                  ) : m.banned ? (
                    <span className={`${styles.badge} ${own.banned}`}>정지됨</span>
                  ) : (
                    <span className={`${styles.badge} ${styles.published}`}>활동 중</span>
                  )}
                </td>
                <td className={own.actions}>
                  {m.operator ? null : (
                    <Button size="sm" variant="ghost" onPress={() => setTarget(m)}>
                      {m.banned ? "정지 풀기" : "정지하기"}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length ? null : <p className={styles.empty}>맞는 회원이 없어요</p>}
      </div>
      <Dialog
        isOpen={!!target}
        onOpenChange={(o) => {
          if (!o) setTarget(null);
        }}
        variant={target?.banned ? "confirm" : "danger"}
        title={target?.banned ? "정지를 풀까요?" : "이 회원을 정지할까요?"}
        description={
          target
            ? target.banned
              ? `${target.nickname} 님이 다시 일정 올리기·좋아요·신고를 할 수 있어요.`
              : `${target.nickname} 님은 일정 올리기·좋아요·신고를 못 하고, 로그인하면 바로 로그아웃돼요. 올린 글은 그대로 남아요.`
            : undefined
        }
        confirmLabel={target?.banned ? "정지 풀기" : "정지하기"}
        cancelLabel="취소"
        onConfirm={() => {
          if (!target) return;
          const t = target;
          start(async () => {
            try {
              await setMemberBan(t.id, !t.banned);
              toast.show({ message: t.banned ? "정지를 풀었어요" : "정지했어요", icon: "success" });
            } catch {
              toast.show({ message: "바꾸지 못했어요", icon: "error" });
            }
          });
        }}
      />
      {pending ? <span className={styles.caption}>바꾸는 중…</span> : null}
    </div>
  );
}
