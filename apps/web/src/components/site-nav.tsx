"use client";

// 머리글 오른쪽 바로가기. 아이콘만 있으면 눌러 볼 마음이 잘 안 들어서, 흰 알약 안에 아이콘 + 이름을 함께 둔다.
// 지금 보고 있는 화면은 초록으로 표시한다.
// 주소(usePathname)는 요청 때만 알 수 있어서 <Suspense> 안에서 읽는다. 미리 만들어 두는 화면 틀에는
// 같은 모양의 바로가기를 표시 없이 그려 두므로, 머리글 자리와 모양은 바뀌지 않는다.
import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarIcon, BookmarkIcon, MapPinIcon, SearchIcon } from "@/components/icons";
import styles from "./page-shell.module.css";

const ITEMS = [
  { href: "/search", label: "검색", icon: <SearchIcon /> },
  { href: "/schedule", label: "일정", icon: <CalendarIcon /> },
  { href: "/map", label: "지도", icon: <MapPinIcon /> },
  { href: "/saved", label: "찜", icon: <BookmarkIcon /> },
];

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="바로가기" className={styles.nav}>
      {ITEMS.map((item) => {
        const current = pathname === item.href || (pathname?.startsWith(`${item.href}/`) ?? false);
        return (
          <Link key={item.href} href={item.href} className={styles.navItem} aria-current={current ? "page" : undefined}>
            <span className={styles.navIcon}>{item.icon}</span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function CurrentNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

export function SiteNav() {
  return (
    <Suspense fallback={<NavLinks pathname={null} />}>
      <CurrentNavLinks />
    </Suspense>
  );
}
