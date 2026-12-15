import Link from "next/link";
import type { ReactNode } from "react";
import { TextButton } from "@otbon/react";
import { SiteNav } from "@/components/site-nav";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import styles from "./page-shell.module.css";

// 방문자 화면의 공통 틀: 머리글(로고·검색·지도), 본문, 바닥글(문의하기·약관·개인정보·내 정보)
// 제휴 안내는 제휴 링크가 있는 게시물에만 붙인다(PostView)
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link href="/" className={styles.logo} aria-label="Duckeep 홈">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" className={styles.logoMark} />
          <span className={styles.logoText}>Duckeep</span>
        </Link>
        <SiteNav />
      </header>
      <main className={styles.main}>{children}</main>
      <footer className={styles.footer}>
        <nav aria-label="사이트 정보" className={styles.footerLinks}>
          <TextButton href="/contact" variant="neutral" size="sm">
            문의하기
          </TextButton>
          <TextButton href="/terms" variant="neutral" size="sm">
            이용약관
          </TextButton>
          <TextButton href="/privacy" variant="neutral" size="sm">
            개인정보 처리방침
          </TextButton>
          {MEMBERS_ENABLED ? (
            <TextButton href="/me" variant="neutral" size="sm">
              내 정보
            </TextButton>
          ) : null}
        </nav>
        <p>© 2026 Duckeep</p>
      </footer>
    </div>
  );
}
