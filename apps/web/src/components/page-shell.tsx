import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AccountMenu } from "./account-menu";
import { HeaderBell } from "./header-bell";
import { PUSH_ENABLED } from "@/lib/push-config";
import { IconButton, TextButton } from "@otbon/react";
import { BookmarkIcon, SearchIcon } from "@/components/icons";
import { HeaderSearch } from "@/components/header-search";
import { SiteNav } from "@/components/site-nav";
import { UploadMenu } from "@/components/upload-menu";
import { SocialLinks } from "@/components/social-links";
import { getSeriesList, getSiteProfile } from "@/lib/content";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import styles from "./page-shell.module.css";

// 방문자 화면의 공통 틀. 바닥글에는 SNS(스레드·인스타) 바로가기를 둔다.
// 머리글: 로고 · 메뉴(홈·일정·굿즈 자랑·추천·지도) · 검색 · 찜 · 내 정보 · 올리기. 오른쪽 조작은 모두 높이 40px(옷본 control-md). 좁은 화면은 메뉴가 둘째 줄로 내려간다.
// 머리글·바닥글은 어느 화면에서나 같은 폭·같은 자리라 화면을 옮겨도 움직이지 않는다. 본문 폭만 width로 고른다
// (wide: 목록·홈처럼 여러 칸 / narrow: 글 읽기·입력 화면).
export async function PageShell({ children, width = "narrow" }: { children: ReactNode; width?: "wide" | "narrow" }) {
  const [series, profile] = await Promise.all([getSeriesList(), getSiteProfile()]);
  const seriesSlugs = series.map((s) => s.slug);

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.logo} aria-label="Duckeep 홈">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="" className={styles.logoMark} />
            <span className={styles.logoText}>Duckeep</span>
          </Link>
          <div className={styles.navWide}>
            <SiteNav seriesSlugs={seriesSlugs} firstSeries={seriesSlugs[0] ?? "pick"} />
          </div>
          <div className={styles.actions}>
            {/* 검색어를 읽느라 요청 때 그려지는 부분이라 따로 감싼다. 그리기 전에는 같은 모양의 링크 */}
            <div className={styles.searchSlot}>
              <Suspense
                fallback={
                  <Link href="/search" className={styles.searchPill}>
                    <SearchIcon />
                    캐릭터·작품 이름으로 찾기
                  </Link>
                }
              >
                <HeaderSearch />
              </Suspense>
            </div>
            <span className={styles.searchIcon}>
              <IconButton href="/search" icon={<SearchIcon />} accessibilityLabel="검색" variant="ghost" />
            </span>
            <IconButton href="/saved" icon={<BookmarkIcon />} accessibilityLabel="저장" variant="ghost" />
            {MEMBERS_ENABLED ? (
              <>
                {PUSH_ENABLED ? <HeaderBell /> : null}
                <AccountMenu />
                <span className={styles.upload}>
                  <UploadMenu />
                </span>
              </>
            ) : null}
          </div>
        </div>
        <div className={styles.navNarrow}>
          <SiteNav seriesSlugs={seriesSlugs} firstSeries={seriesSlugs[0] ?? "pick"} />
        </div>
      </header>
      <main className={width === "wide" ? styles.mainWide : styles.main}>{children}</main>
      <footer className={styles.footer} data-site-footer>
        <div className={styles.footerInner}>
          <nav aria-label="사이트 정보" className={styles.footerLinks}>
            <TextButton href="/install" variant="neutral" size="sm">
              앱으로 추가하기
            </TextButton>
            <TextButton href="/contact" variant="neutral" size="sm">
              문의하기
            </TextButton>
            <TextButton href="/terms" variant="neutral" size="sm">
              이용약관
            </TextButton>
            <TextButton href="/privacy" variant="neutral" size="sm">
              개인정보 처리방침
            </TextButton>
          </nav>
          {profile.links.length ? <SocialLinks links={profile.links} /> : null}
          <p>덕질템·굿즈·장소·일정을 모아 보는 곳 · © 2026 Duckeep</p>
        </div>
      </footer>
    </div>
  );
}
