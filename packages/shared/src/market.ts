// 굿즈 자랑의 "찾아보기" 링크. 판매글 하나가 아니라 검색 결과로 보낸다(중고 판매글은 금방 사라진다).
// 수익(제휴)과 상관없는 편의 기능이다.

/** 번개장터 검색(한국어 이름). 낮은 가격순 */
export function bunjangSearchUrl(nameKo: string): string {
  const keyword = encodeURIComponent(nameKo.trim().replace(/\s+/g, " "));
  return `https://m.bunjang.co.kr/keywords/${keyword}?sort=${encodeURIComponent('["price_asc"]')}`;
}

/**
 * 메루카링(메루카리 구매대행)으로 메루카리 검색(일본어 이름).
 * 메루카링 주소 뒤에 메루카리 검색 주소를 그대로 붙이는 방식이다.
 * 조건: 낮은 가격순, 판매 중, 신품·미사용, 배송비 포함(판매자 부담)
 */
export function mercaringSearchUrl(nameJa: string): string {
  const keyword = encodeURIComponent(nameJa.trim().replace(/\s+/g, " ")).replace(/%20/g, "+");
  const mercari = `https://jp.mercari.com/search?sort=price&order=asc&keyword=${keyword}&item_condition_id=1&shipping_payer_id=2&status=on_sale`;
  return `https://mercaring.co.kr/mercari.s/${mercari}`;
}
