// 굿즈 자랑의 "찾아보기" 링크. 판매글 하나가 아니라 검색 결과로 보낸다(중고 판매글은 금방 사라진다).
// 수익(제휴)과 상관없는 편의 기능이다.

/** 번개장터 검색(한국어 이름). 정렬은 붙이지 않는다(번개장터 기본 그대로) */
export function bunjangSearchUrl(nameKo: string): string {
  const keyword = encodeURIComponent(nameKo.trim().replace(/\s+/g, " "));
  return `https://m.bunjang.co.kr/keywords/${keyword}`;
}

/**
 * 메루카링(메루카리 구매대행)으로 메루카리 검색(일본어 이름).
 * 메루카링 주소 뒤에 메루카리 검색 주소를 그대로 붙이는 방식이다.
 * 정렬·상태 같은 조건은 붙이지 않는다(메루카리 기본 검색 그대로, 회원이 직접 고른다)
 */
export function mercaringSearchUrl(nameJa: string): string {
  const keyword = encodeURIComponent(nameJa.trim().replace(/\s+/g, " ")).replace(/%20/g, "+");
  const mercari = `https://jp.mercari.com/search?keyword=${keyword}`;
  return `https://mercaring.co.kr/mercari.s/${mercari}`;
}
