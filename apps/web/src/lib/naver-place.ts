// 네이버지도 공유 링크(naver.me/…, map.naver.com/…/place/123)에서 장소 이름·주소·좌표를 읽는다(서버 전용).
// 링크를 따라가 플레이스 번호를 찾고, 모바일 플레이스 화면에 들어 있는 값을 읽는다. 못 읽으면 null.
import "server-only";
import { safeFetch } from "@/lib/link-preview";

export type NaverPlace = { placeId: string; name: string; address: string; lat: number; lng: number; naverUrl: string };

const NAVER_HOST = /(^|\.)(naver\.me|naver\.com)$/;

/** JSON 문자열 안의 \uXXXX·\" 등을 풀어 준다 */
function unescapeJson(s: string): string {
  try {
    return JSON.parse(`"${s}"`) as string;
  } catch {
    return s;
  }
}

function placeIdOf(url: string): string | null {
  return /place\/(\d{5,})/.exec(url)?.[1] ?? /[?&](?:pinId|placeId|id)=(\d{5,})/.exec(url)?.[1] ?? null;
}

export async function lookupNaverPlace(raw: string): Promise<NaverPlace | null> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !NAVER_HOST.test(url.hostname)) return null;
  try {
    let id = placeIdOf(url.toString());
    if (!id) {
      const res = await safeFetch(url.toString(), "text/html", 8000);
      id = placeIdOf(res.url || "") ?? placeIdOf((await res.text()).slice(0, 300_000));
    }
    if (!id) return null;
    const page = await safeFetch(`https://m.place.naver.com/place/${id}/home`, "text/html", 8000);
    const html = (await page.text()).slice(0, 1_500_000);
    const og = /<meta[^>]+property="og:title"[^>]+content="([^"]+)"/.exec(html)?.[1];
    const name = (og ? og.replace(/\s*:\s*네이버.*$/, "") : unescapeJson(/"name"\s*:\s*"((?:[^"\\]|\\.){1,80})"/.exec(html)?.[1] ?? "")).trim();
    const road = /"roadAddress"\s*:\s*"((?:[^"\\]|\\.){1,200})"/.exec(html)?.[1];
    const jibun = /"address"\s*:\s*"((?:[^"\\]|\\.){1,200})"/.exec(html)?.[1];
    const xy = /"x"\s*:\s*"?(1[0-9]{2}\.\d+)"?\s*,\s*"y"\s*:\s*"?(-?\d{1,2}\.\d+)"?/.exec(html);
    if (!name || !xy) return null;
    return {
      placeId: id,
      name: name.replace(/&amp;/g, "&").slice(0, 60),
      address: unescapeJson(road ?? jibun ?? "").slice(0, 200),
      lat: Number(xy[2]),
      lng: Number(xy[1]),
      naverUrl: `https://map.naver.com/p/entry/place/${id}`,
    };
  } catch {
    return null;
  }
}
