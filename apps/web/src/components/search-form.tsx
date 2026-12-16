// 검색창. 홈과 검색 결과 화면 위쪽에 둔다. 자바스크립트 없이도 /search?q=… 로 넘어간다.
// 흰 바탕 위에서는 회색 면(search), 회색 띠 위에서는 흰 입력칸(outline). 글자 수 제한은 서버에서 자른다.
import { TextField } from "@otbon/react";
import { SearchIcon } from "@/components/icons";
import styles from "./search-form.module.css";

export function SearchForm({ defaultValue, autoFocus, variant = "outline" }: { defaultValue?: string; autoFocus?: boolean; variant?: "outline" | "search" }) {
  return (
    <form action="/search" method="get" role="search" className={styles.form}>
      <TextField
        label="검색"
        isLabelHidden
        name="q"
        type="search"
        size="lg"
        variant={variant}
        defaultValue={defaultValue}
        placeholder="캐릭터·작품 이름으로 찾기"
        iconStart={<SearchIcon />}
        autoFocus={autoFocus}
        autoComplete="off"
      />
    </form>
  );
}
