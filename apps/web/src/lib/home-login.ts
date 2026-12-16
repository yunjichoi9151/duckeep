"use client";

// 아이폰 홈 화면 덕킵 로그인(브라우저 쪽). 시작할 때 만든 비밀 값(verifier)을 이 기기에 10분 둔다.
// 서버 흐름은 lib/app-login.ts 아래쪽 설명

const KEY = "duckeep:home-login";
const TTL = 10 * 60 * 1000;

export type PendingHomeLogin = { verifier: string; next: string; at: number };

/** 홈 화면에 추가해서 연 아이폰 덕킵인지 */
export function isIosHomeScreen(): boolean {
  return (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** verifier를 만들어 두고 challenge를 돌려준다 */
export async function beginHomeLogin(next: string): Promise<string> {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  try {
    localStorage.setItem(KEY, JSON.stringify({ verifier, next, at: Date.now() } satisfies PendingHomeLogin));
  } catch {
    // 저장이 막힌 경우: 홈 화면 안에서 끝나면 쿠키로 로그인되므로 그대로 진행한다
  }
  return b64url(digest);
}

export function pendingHomeLogin(): PendingHomeLogin | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as PendingHomeLogin | null;
    if (!v || typeof v.verifier !== "string" || Date.now() - v.at > TTL) return null;
    return v;
  } catch {
    return null;
  }
}

export function clearHomeLogin() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // 무시
  }
}
