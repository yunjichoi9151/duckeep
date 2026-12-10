"use client";

// 머리글 오른쪽 바로가기. 아이콘만 있으면 눌러 볼 마음이 잘 안 들어서, 흰 알약 안에 아이콘 + 이름을 함께 둔다.
// 지금 보고 있는 화면은 초록으로 표시한다.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartIcon, MapPinIcon, SearchIcon } from "@/components/icons";
import styles from "./page-shell.module.css";

const ITEMS = [
  { href: "/search", label: "검색", icon: <SearchIcon /> },
  { href: "/map", label: "지도", icon: <MapPinIcon /> },
  { href: "/saved", label: "찜", icon: <HeartIcon /> },
];

export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="바로가기" className={styles.nav}>
      {ITEMS.map((item) => {
        const current = pathname === item.href;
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
