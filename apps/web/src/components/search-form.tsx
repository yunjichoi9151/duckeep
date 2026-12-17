// 검색 화면(좁은 화면) 위의 검색칸. 최근 검색어·비슷한 검색어가 아래로 펼쳐진다(SearchBox).
import { SearchBox } from "@/components/search-box";

export function SearchForm({ defaultValue, autoFocus }: { defaultValue?: string; autoFocus?: boolean }) {
  return <SearchBox key={defaultValue ?? ""} variant="page" defaultValue={defaultValue} autoFocus={autoFocus} />;
}
