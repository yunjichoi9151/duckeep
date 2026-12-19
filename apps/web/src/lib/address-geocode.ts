// 주소(도로명·지번)로 위치 찾기(서버 전용). 일정 올리기에서 지도 링크 대신 주소를 붙여 넣었을 때 쓴다.
// OpenStreetMap(Nominatim) 검색을 쓴다. 층·호수·괄호·건물 이름 같은 덧붙인 말이 있으면 못 찾는 일이 많아서, 못 찾으면 그걸 떼고 다시 찾는다.
import "server-only";

export type GeocodedAddress = { address: string; lat: number; lng: number; country: string };

/** 관리 화면의 나라 선택지와 같은 값. 그 밖은 ZZ */
const KNOWN = new Set(["KR", "JP", "TW", "CN", "HK", "TH", "US"]);

/** 주소처럼 보이는 글인지(링크가 아니고, 숫자가 들어 있고, 너무 짧지 않다) */
export function looksLikeAddress(raw: string): boolean {
  const v = raw.trim();
  if (v.length < 6 || v.length > 200) return false;
  if (/^https?:\/\//i.test(v) || /^[a-z0-9-]+\.[a-z]{2,}\//i.test(v)) return false;
  return /\d/.test(v);
}

/** 층·호·괄호·쉼표 뒤 덧붙인 말을 뗀 주소 */
function trimmed(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, " ")
    .replace(/,.*$/, " ")
    .replace(/\s(지하\s?)?[B]?\d+\s?층.*$/i, " ")
    .replace(/\s\d+\s?호.*$/, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function search(q: string): Promise<GeocodedAddress | null> {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&accept-language=ko&q=${encodeURIComponent(q)}`, {
      headers: { "user-agent": "Duckeep/1.0 (+https://www.duckeep.com/contact)" },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const list = (await res.json()) as { lat?: string; lon?: string; address?: { country_code?: string } }[];
    const hit = list[0];
    const lat = Number(hit?.lat);
    const lng = Number(hit?.lon);
    if (!hit || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    const code = (hit.address?.country_code ?? "").toUpperCase();
    return { address: q.slice(0, 200), lat, lng, country: KNOWN.has(code) ? code : code ? "ZZ" : "KR" };
  } catch {
    return null;
  }
}

/** 주소로 위치를 찾는다. 저장하는 주소는 회원이 적은 그대로(덧붙인 말 포함) 둔다 */
export async function geocodeAddress(raw: string): Promise<GeocodedAddress | null> {
  const full = raw.trim().replace(/\s+/g, " ");
  if (!looksLikeAddress(full)) return null;
  // 찾는 순서: 도로명 번호까지만("○○로 12", 건물 이름·층 등을 뗀 것) → 층·호·괄호만 뗀 것 → 일본식 번지 줄이기 → 적은 그대로.
  // Nominatim은 1초에 한 번까지라 사이를 띄운다
  const short = trimmed(full).replace(/(로|길)\s+(\d+(?:번)?길)/g, "$1$2");
  const road = /^(.*?(?:로|길)\s?\d+(?:-\d+)?)(?=\s|$)/.exec(short)?.[1];
  const block = /\d+(?:-\d+)+$/.test(short) ? [short.replace(/-\d+$/, ""), short.replace(/(\d+)(?:-\d+)+$/, "$1")] : [];
  const tries = [...new Set([road, short, ...block, full].filter((q): q is string => !!q))].slice(0, 4);
  let hit: GeocodedAddress | null = null;
  for (const [i, q] of tries.entries()) {
    if (i > 0) await new Promise((r) => setTimeout(r, 1100));
    hit = await search(q);
    if (hit) break;
  }
  return hit ? { ...hit, address: full.slice(0, 200) } : null;
}
