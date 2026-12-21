"use client";

// 관리 화면 왼쪽 메뉴(넓은 화면) · 서랍 메뉴(좁은 화면).
// 대시보드 아래로 상위 메뉴 묶음 3개: 콘텐츠(올리는 것) · 회원(사람이 보낸 것) · 운영(살피는 것).
// 묶음 이름은 아이콘 + 진한 글씨, 하위 메뉴는 세로 안내선 오른쪽으로 들여 써서 위계가 보이게 한다.
// 옷본 SideNav는 묶음 아이콘·개수 배지·안내선이 없어 덕킵 안에서 직접 그린다(docs/otbon-feedback.md)
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import styles from "./admin-nav.module.css";

export type AdminNavCounts = { reports: number; inquiries: number; threads: number; errors: number };

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

type Item = { id: string; label: string; href: string; count?: keyof AdminNavCounts };
const GROUPS: { id: string; title: string; icon: ReactNode; items: Item[] }[] = [
  {
    id: "content",
    title: "콘텐츠",
    icon: <Icon d="M4 5h16v14H4zM4 9h16" />,
    items: [
      { id: "posts", label: "게시물", href: "/admin/posts" },
      { id: "schedules", label: "일정", href: "/admin/schedules" },
      { id: "import", label: "스레드 글 가져오기", href: "/admin/import" },
      { id: "places", label: "장소", href: "/admin/places" },
      { id: "lists", label: "지도 목록", href: "/admin/lists" },
      { id: "tags", label: "태그", href: "/admin/tags" },
    ],
  },
  {
    id: "members",
    title: "회원",
    icon: <Icon d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20c1-3.5 3.7-5.5 7-5.5s6 2 7 5.5" />,
    items: [
      { id: "members", label: "회원 목록", href: "/admin/members" },
      { id: "reports", label: "신고", href: "/admin/reports", count: "reports" },
      { id: "threads", label: "스레드 인증", href: "/admin/threads", count: "threads" },
      { id: "inquiries", label: "문의", href: "/admin/inquiries", count: "inquiries" },
    ],
  },
  {
    id: "ops",
    title: "운영",
    icon: <Icon d="M5 19V11M12 19V5M19 19v-6" />,
    items: [
      { id: "stats", label: "통계", href: "/admin/stats" },
      { id: "errors", label: "오류 기록", href: "/admin/errors", count: "errors" },
      { id: "settings", label: "설정", href: "/admin/settings" },
    ],
  },
];

export function AdminNav({ counts }: { counts: AdminNavCounts }) {
  const pathname = usePathname();
  const seg = pathname.split("/")[2] ?? "";
  const link = (id: string, label: string, href: string, n?: number) => {
    const on = id === "home" ? pathname === "/admin" : seg === id;
    return (
      <Link href={href} className={styles.item} aria-current={on ? "page" : undefined}>
        <span className={styles.label}>{label}</span>
        {n ? (
          <span className={styles.count} aria-label={`${n}개`}>
            {n}
          </span>
        ) : null}
      </Link>
    );
  };
  return (
    <nav aria-label="관리 메뉴" className={styles.nav}>
      {link("home", "대시보드", "/admin")}
      {GROUPS.map((g) => (
        <section key={g.id} className={styles.group} aria-labelledby={`nav-${g.id}`}>
          <h2 id={`nav-${g.id}`} className={styles.groupTitle}>
            {g.icon}
            {g.title}
          </h2>
          <div className={styles.children}>
            {g.items.map((i) => (
              <div key={i.id}>{link(i.id, i.label, i.href, i.count ? counts[i.count] : undefined)}</div>
            ))}
          </div>
        </section>
      ))}
    </nav>
  );
}
