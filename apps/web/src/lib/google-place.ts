// 구글맵 공유 링크(maps.app.goo.gl/…, google.com/maps/place/…)에서 장소 이름·좌표를 읽는다(서버 전용).
// 링크를 따라가 최종 주소의 /place/이름/ 과 좌표(!3d·!4d 또는 @위도,경도)를 쓴다.
// 구글은 주소를 주지 않아서, 나라·주소는 좌표로 OpenStreetMap(Nominatim) 역지오코딩에서 찾는다(못 찾으면 비워 둔다).
import "server-only";
import { coordsFromGoogleMapsUrl } from "@duckeep/shared";
import { safeFetch } from "@/lib/link-preview";

export type GooglePlace = { name: string; address: string; lat: number; lng: number; country: string; googleUrl: string };

const GOOGLE_HOST = /(^|\.)(maps\.app\.goo\.gl|goo\.gl|google\.com|google\.co\.kr|google\.co\.jp)$/;
/** 관리 화면의 나라 선택지와 같은 값. 그 밖은 ZZ */
const KNOWN = new Set(["KR", "JP", "TW", "CN", "HK", "TH", "US"]);

export const isGoogleMapsUrl = (raw: string) => {
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" && GOOGLE_HOST.test(u.hostname) && (u.hostname.includes("goo.gl") || u.pathname.startsWith("/maps") || u.hostname.startsWith("maps."));
  } catch {
    return false;
  }
};

/** 최종 주소의 /maps/place/이름/ 부분 */
function nameOf(url: string): string {
  const m = /\/maps\/place\/([^/@?]+)/.exec(url);
  if (!m) return "";
  try {
    return decodeURIComponent(m[1].replace(/\+/g, " ")).trim();
  } catch {
    return m[1].replace(/\+/g, " ").trim();
  }
}

/** 동의 화면(consent.google.com)으로 가면 continue= 안의 원래 주소를 쓴다 */
function unwrapConsent(url: string): string {
  try {
    const u = new URL(url);
    if (u.hostname.startsWith("consent.")) return u.searchParams.get("continue") ?? url;
  } catch {
    // 그대로
  }
  return url;
}

async function reverse(lat: number, lng: number): Promise<{ country: string; address: string }> {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&accept-language=ko`, {
      headers: { "user-agent": "Duckeep/1.0 (+https://www.duckeep.com/contact)" },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return { country: "", address: "" };
    const data = (await res.json()) as { display_name?: string; address?: { country_code?: string } };
    const code = (data.address?.country_code ?? "").toUpperCase();
    return { country: KNOWN.has(code) ? code : code ? "ZZ" : "", address: (data.display_name ?? "").slice(0, 200) };
  } catch {
    return { country: "", address: "" };
  }
}

export async function lookupGooglePlace(raw: string): Promise<GooglePlace | null> {
  if (!isGoogleMapsUrl(raw)) return null;
  try {
    let finalUrl = raw.trim();
    if (!/\/maps\/place\//.test(finalUrl) || !coordsFromGoogleMapsUrl(finalUrl)) {
      const res = await safeFetch(finalUrl, "text/html", 8000);
      finalUrl = unwrapConsent(res.url || finalUrl);
    }
    const name = nameOf(finalUrl);
    const coords = coordsFromGoogleMapsUrl(finalUrl);
    if (!name || !coords) return null;
    const where = await reverse(coords.lat, coords.lng);
    return { name: name.slice(0, 60), address: where.address, lat: coords.lat, lng: coords.lng, country: where.country || "ZZ", googleUrl: raw.trim() };
  } catch {
    return null;
  }
}
