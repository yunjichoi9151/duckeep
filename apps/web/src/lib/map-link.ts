// 지도 링크 다루기(브라우저·서버 공용)

/**
 * 지도 앱의 "공유"로 복사한 글에서 링크만 꺼낸다.
 * 네이버지도 공유는 "[네이버지도]\n장소 이름\n주소\nhttps://naver.me/…"처럼 이름·주소가 함께 붙는다.
 * 링크가 없으면(주소를 적은 경우) 적은 그대로 돌려준다.
 */
export function extractMapLink(text: string): string {
  const m = text.match(/https?:\/\/[^\s<>"')\]]+/i);
  return m ? m[0] : text;
}

export const isUrl = (text: string) => /^https?:\/\//i.test(text.trim());
