"use client";

// 넓은 화면 머리글의 검색칸. 여기서 바로 입력해 /search?q=… 로 간다(검색 화면에 칸을 하나 더 두지 않는다).
// 검색 화면에서는 지금 검색어를 채워 두고, 검색어가 없으면 바로 입력할 수 있게 커서를 둔다.
import { usePathname, useSearchParams } from "next/navigation";
import { SearchIcon } from "@/components/icons";
import styles from "./page-shell.module.css";

export function HeaderSearch() {
  const pathname = usePathname();
  const params = useSearchParams();
  const onSearch = pathname === "/search";
  const q = onSearch ? (params.get("q") ?? "") : "";
  return (
    <form action="/search" method="get" role="search" className={styles.searchPill}>
      <SearchIcon />
      <input
        key={q}
        name="q"
        type="search"
        defaultValue={q}
        placeholder="캐릭터·작품 이름으로 찾기"
        aria-label="검색"
        autoFocus={onSearch && !q}
        autoComplete="off"
        enterKeyHint="search"
        maxLength={100}
        className={styles.searchInput}
      />
    </form>
  );
}
