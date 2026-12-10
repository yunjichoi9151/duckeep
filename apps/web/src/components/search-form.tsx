// 검색창. 홈과 검색 결과 화면 위쪽에 둔다. 자바스크립트 없이도 /search?q=… 로 넘어간다.
// 페이지 바탕이 회색이라 회색 면(search) 대신 흰 입력칸(outline)을 쓴다. 글자 수 제한은 서버에서 자른다.
import { TextField } from "@otbon/react";
import { SearchIcon } from "@/components/icons";
import styles from "./search-form.module.css";

export function SearchForm({ defaultValue, autoFocus }: { defaultValue?: string; autoFocus?: boolean }) {
  return (
    <form action="/search" method="get" role="search" className={styles.form}>
      <TextField
        label="검색"
        isLabelHidden
        name="q"
        type="search"
        size="lg"
        defaultValue={defaultValue}
        placeholder="캐릭터·작품 이름이나 번호로 찾기"
        iconStart={<SearchIcon />}
        autoFocus={autoFocus}
        autoComplete="off"
      />
    </form>
  );
}
