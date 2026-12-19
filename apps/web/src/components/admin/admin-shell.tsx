// 관리자 화면 공통 틀(대시보드형).
//   넓은 화면(960px~): 왼쪽 메뉴(240px, 옷본 SideNav) + 오른쪽 본문(쪽 제목·버튼 → 내용)
//   좁은 화면: 위쪽 제목줄(뒤로 가기 또는 메뉴 버튼 · 제목 · 오른쪽 버튼) + 본문
// 넓은 화면에서는 제목 위 "← 상위 화면" 글자 링크를 두지 않는다(왼쪽 메뉴가 지금 위치를 보여 주고, 위 단계는 메뉴로 간다).
// width: narrow(입력 양식·목록, 720px) | wide(대시보드·통계, 1200px)
import type { ReactNode } from "react";
import Link from "next/link";
import { AdminMenuButton } from "./admin-menu-button";
import { AdminNav, type AdminNavCounts } from "./admin-nav";
import { AdminNavFooter } from "./admin-nav-footer";
import { AdminTopBar } from "./admin-top-bar";
import { countNewInquiries, countRecentClientErrors } from "@/lib/admin-data";
import { createOperatorClient } from "@/lib/supabase/server";
import styles from "./admin-shell.module.css";

/** 메뉴 옆 개수: 처리 안 한 신고, 새 문의, 확인 기다리는 스레드 인증, 최근 24시간 오류 */
async function navCounts(): Promise<AdminNavCounts> {
  const supabase = await createOperatorClient();
  const [reports, inquiries, threads, errors] = await Promise.all([
    supabase.from("reports").select("id", { count: "exact", head: true }).is("resolved_at", null),
    countNewInquiries(),
    supabase.from("threads_claims").select("user_id", { count: "exact", head: true }).not("requested_at", "is", null).is("rejected_at", null),
    countRecentClientErrors(),
  ]);
  return { reports: reports.count ?? 0, inquiries, threads: threads.count ?? 0, errors };
}

type Props = {
  title: string;
  back?: { href: string; label: string };
  end?: ReactNode;
  width?: "narrow" | "wide";
  children: ReactNode;
};

export async function AdminShell({ title, back, end, width = "narrow", children }: Props) {
  const counts = await navCounts();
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
          <AdminNav counts={counts} />
        </div>
        <AdminNavFooter />
      </aside>

      <div className={styles.body}>
        <div className={styles.mobileBar}>
          <AdminTopBar title={title} back={back} end={end} menu={back ? undefined : <AdminMenuButton counts={counts} />} />
        </div>
        <main className={`${styles.main} ${width === "wide" ? styles.wide : ""}`}>
          <header className={styles.pageHead}>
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
