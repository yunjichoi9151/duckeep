// 쿠팡 파트너스 Open API(공식). 최종 승인 뒤 발급되는 키가 있을 때만 쓴다.
// - 딥링크: 일반 쿠팡 상품 주소 → 내 파트너스 링크(link.coupang.com/a/…)
// - 상품 검색: 키워드로 상품 이름·가격·사진·파트너스 링크
// 키는 서버에서만 쓴다(NEXT_PUBLIC_ 금지). 쿠팡은 호출이 많으면 키를 막으므로(시간당 호출 수 제한),
// 관리자가 버튼을 눌렀을 때만 부르고 이 서버에서도 시간당 횟수를 세어 넘지 않게 한다.
import "server-only";
import { createHmac } from "node:crypto";

const HOST = "https://api-gateway.coupang.com";
const BASE = "/v2/providers/affiliate_open_api/apis/openapi/v1";
/** 쿠팡 제한보다 넉넉히 낮게 잡은 시간당 호출 수 */
const HOURLY_LIMIT = 20;
const calls: number[] = [];

export function isCoupangApiReady(): boolean {
  return !!(process.env.COUPANG_ACCESS_KEY && process.env.COUPANG_SECRET_KEY);
}

function subId(): string | undefined {
  const s = process.env.COUPANG_SUB_ID?.trim();
  return s && /^[A-Za-z0-9]{1,20}$/.test(s) ? s : undefined;
}

/** 쿠팡이 정한 서명: yyMMdd'T'HHmmss'Z'(UTC) + 메서드 + 경로 + 쿼리를 시크릿 키로 HMAC-SHA256 */
function authorization(method: string, path: string, query: string): string {
  const d = new Date().toISOString(); // 2026-12-11T06:30:00.000Z
  const signedDate = `${d.slice(2, 4)}${d.slice(5, 7)}${d.slice(8, 10)}T${d.slice(11, 13)}${d.slice(14, 16)}${d.slice(17, 19)}Z`;
  const message = signedDate + method + path + query;
  const signature = createHmac("sha256", process.env.COUPANG_SECRET_KEY ?? "").update(message).digest("hex");
  return `CEA algorithm=HmacSHA256, access-key=${process.env.COUPANG_ACCESS_KEY}, signed-date=${signedDate}, signature=${signature}`;
}

function takeQuota() {
  const hourAgo = Date.now() - 60 * 60 * 1000;
  while (calls.length && calls[0] < hourAgo) calls.shift();
  if (calls.length >= HOURLY_LIMIT) {
    const waitMin = Math.ceil((calls[0] + 60 * 60 * 1000 - Date.now()) / 60000);
    throw new Error(`쿠팡 API를 한 시간에 너무 많이 불렀어요. ${waitMin}분 뒤에 다시 해 주세요`);
  }
  calls.push(Date.now());
}

async function call<T>(method: "GET" | "POST", path: string, params: Record<string, string> = {}, body?: unknown): Promise<T> {
  if (!isCoupangApiReady()) throw new Error("쿠팡 파트너스 API 키가 아직 없어요");
  takeQuota();
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${HOST}${path}${query ? `?${query}` : ""}`, {
    method,
    headers: { Authorization: authorization(method, path, query), "Content-Type": "application/json;charset=UTF-8" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as { rCode?: string; rMessage?: string; data?: T } | null;
  if (!res.ok || !json || (json.rCode && json.rCode !== "0")) {
    if (res.status === 401 || res.status === 403) throw new Error("쿠팡 API 키를 확인해 주세요(인증 실패)");
    if (res.status === 429) throw new Error("쿠팡 API 호출 한도를 넘었어요. 한 시간 뒤에 다시 해 주세요");
    throw new Error(json?.rMessage ? `쿠팡 API: ${json.rMessage}` : `쿠팡 API에 연결하지 못했어요 (${res.status})`);
  }
  return json.data as T;
}

/** 일반 쿠팡 주소를 내 파트너스 링크로 바꾼다. 이미 파트너스 링크면 그대로 */
export async function toPartnersLink(url: string): Promise<string> {
  const data = await call<{ originalUrl: string; shortenUrl: string }[]>(
    "POST",
    `${BASE}/deeplink`,
    {},
    { coupangUrls: [url], ...(subId() ? { subId: subId() } : {}) },
  );
  const link = data?.[0]?.shortenUrl;
  if (!link) throw new Error("이 주소는 파트너스 링크로 바꿀 수 없어요(쿠팡 상품 주소인지 확인해 주세요)");
  return link;
}

export type CoupangProduct = {
  id: number;
  name: string;
  price: number;
  imageUrl: string;
  /** 이미 내 파트너스 링크 */
  url: string;
  isRocket: boolean;
};

/** 키워드로 상품 찾기(최대 10개) */
export async function searchCoupangProducts(keyword: string): Promise<CoupangProduct[]> {
  const data = await call<{
    productData?: { productId: number; productName: string; productPrice: number; productImage: string; productUrl: string; isRocket: boolean }[];
  }>("GET", `${BASE}/products/search`, { keyword, limit: "10", ...(subId() ? { subId: subId()! } : {}) });
  return (data?.productData ?? []).map((p) => ({
    id: p.productId,
    name: p.productName,
    price: p.productPrice,
    imageUrl: p.productImage,
    url: p.productUrl,
    isRocket: !!p.isRocket,
  }));
}
