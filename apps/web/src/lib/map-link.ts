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

/**
 * 사람이 적은 주소를 http(s) 주소로 맞춘다. "web.everland.com/…"처럼 앞의 https://를 빼고 적어도 받는다.
 * 공유로 복사한 글처럼 앞뒤에 다른 글이 붙어 있으면 그 안의 주소만 쓴다. 주소로 볼 수 없으면 null.
 */
export function normalizeWebUrl(raw: string): string | null {
  let v = raw.trim();
  if (!v) return null;
  const found = v.match(/https?:\/\/[^\s<>"')\]]+/i);
  if (found) v = found[0];
  // 스킴 없이 적은 도메인(점이 있고 빈칸이 없음): https:// 를 붙인다(www.는 붙이지 않는다 — web.everland.com처럼 다른 주소가 된다)
  else if (/^[^\s/:]+\.[a-z]{2,}([/:?#]\S*)?$/i.test(v)) v = `https://${v.replace(/^\/+/, "")}`;
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}
