"use client";

// 머리글 메뉴: 홈 · 일정 · 굿즈 자랑 · 추천 · 지도. 지금 보는 화면은 밑줄로 표시한다.
// "추천"은 추천 전체(/recommend)와 종류별(덕질템·굿즈 소개·정보 소개·장소 추천) 목록, 게시물 화면을 함께 가리킨다.
// 주소(usePathname)는 요청 때만 알 수 있어서 <Suspense> 안에서 읽는다. 미리 만들어 두는 틀에는 표시 없이 같은 모양을 그린다.
import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./page-shell.module.css";

type Props = { seriesSlugs: string[]; firstSeries: string };

function isCurrent(href: string, pathname: string, seriesSlugs: string[]): boolean {
  if (href === "/") return pathname === "/";
  if (href === "@series") {
    const first = pathname.split("/")[1] ?? "";
    return first === "recommend" || seriesSlugs.includes(first);
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ pathname, seriesSlugs }: Props & { pathname: string | null }) {
  const items = [
    { href: "/", key: "/", label: "홈" },
    { href: "/schedule", key: "/schedule", label: "일정" },
    { href: "/goods", key: "/goods", label: "굿즈 자랑" },
    { href: "/recommend", key: "@series", label: "추천" },
    { href: "/map", key: "/map", label: "지도" },
  ];
  return (
    <nav aria-label="주요 메뉴" className={styles.nav}>
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          className={styles.navItem}
          aria-current={pathname && isCurrent(item.key, pathname, seriesSlugs) ? "page" : undefined}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

function CurrentNavLinks(props: Props) {
  return <NavLinks {...props} pathname={usePathname()} />;
}

export function SiteNav(props: Props) {
  return (
    <Suspense fallback={<NavLinks {...props} pathname={null} />}>
      <CurrentNavLinks {...props} />
    </Suspense>
  );
}
