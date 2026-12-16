// 관리자 화면 공통 틀(대시보드형).
//   넓은 화면(960px~): 왼쪽 메뉴(240px, 옷본 SideNav) + 오른쪽 본문(쪽 제목·버튼 → 내용)
//   좁은 화면: 위쪽 제목줄(뒤로 가기 또는 메뉴 버튼 · 제목 · 오른쪽 버튼) + 본문
// width: narrow(입력 양식·목록, 720px) | wide(대시보드·통계, 1200px)
import type { ReactNode } from "react";
import Link from "next/link";
import { TextButton } from "@otbon/react";
import { ChevronLeftIcon } from "@/components/icons";
import { AdminMenuButton } from "./admin-menu-button";
import { AdminNav } from "./admin-nav";
import { AdminNavFooter } from "./admin-nav-footer";
import { AdminTopBar } from "./admin-top-bar";
import styles from "./admin-shell.module.css";

type Props = {
  title: string;
  back?: { href: string; label: string };
  end?: ReactNode;
  width?: "narrow" | "wide";
  children: ReactNode;
};

export function AdminShell({ title, back, end, width = "narrow", children }: Props) {
  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <Link href="/admin" className={styles.brand}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" width={24} height={24} />
          <span>
            Duckeep <span className={styles.brandSub}>관리</span>
          </span>
        </Link>
        <div className={styles.navScroll}>
          <AdminNav />
        </div>
        <AdminNavFooter />
      </aside>

      <div className={styles.body}>
        <div className={styles.mobileBar}>
          <AdminTopBar title={title} back={back} end={end} menu={back ? undefined : <AdminMenuButton />} />
        </div>
        <main className={`${styles.main} ${width === "wide" ? styles.wide : ""}`}>
          <header className={styles.pageHead}>
            {back ? (
              <TextButton href={back.href} variant="neutral" size="sm" iconStart={<ChevronLeftIcon />}>
                {back.label}
              </TextButton>
            ) : null}
            <div className={styles.titleRow}>
              <h1 className={styles.title}>{title}</h1>
              {end ? <div className={styles.end}>{end}</div> : null}
            </div>
          </header>
          {children}
        </main>
      </div>
    </div>
  );
}
