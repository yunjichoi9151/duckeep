// 네이버 로그인. Supabase가 네이버를 기본으로 지원하지 않고, 네이버의 회원 정보가 한 겹 감싸져 와서(response.id)
// Supabase의 직접 추가 기능으로도 읽지 못한다. 그래서 덕킵 서버에서 네이버 로그인을 받고 Supabase 계정과 잇는다.
//   1) /auth/naver/start: 위조 방지 값(state)을 쿠키에 두고 네이버 로그인 화면으로 보낸다
//   2) /auth/naver/callback: state를 확인하고, 코드를 토큰으로 바꿔 네이버 회원 번호만 받는다
//   3) 회원 번호로 만든 내부용 이메일의 Supabase 계정을 찾거나 만들고, 일회용 링크 값으로 바로 로그인 쿠키를 만든다
// 네이버의 이름·별명·사진·이메일은 저장하지 않는다. 회원 번호도 그대로 두지 않고 해시로 바꿔 쓴다.
import "server-only";
import { createHash } from "node:crypto";

export const NAVER_STATE_COOKIE = "duckeep_naver_state";

/** 회원 번호로 만든 내부용 이메일. 덕킵 도메인 아래라 메일이 오가지 않고, 회원 번호는 드러나지 않는다 */
export function naverAccountEmail(naverId: string): string {
  const hash = createHash("sha256").update(`naver:${naverId}`).digest("hex").slice(0, 40);
  return `n-${hash}@naver-login.duckeep.com`;
}

function config() {
  const clientId = process.env.NAVER_LOGIN_CLIENT_ID;
  const clientSecret = process.env.NAVER_LOGIN_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function isNaverLoginReady(): boolean {
  return config() !== null;
}

export function naverAuthorizeUrl(state: string, redirectUri: string): string | null {
  const c = config();
  if (!c) return null;
  const url = new URL("https://nid.naver.com/oauth2.0/authorize");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", c.clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", state);
  return url.toString();
}

/** 코드를 토큰으로 바꾸고 네이버 회원 번호를 돌려준다. 실패하면 null */
export async function fetchNaverId(code: string, state: string): Promise<string | null> {
  const c = config();
  if (!c) return null;
  try {
    const tokenRes = await fetch("https://nid.naver.com/oauth2.0/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: c.clientId,
        client_secret: c.clientSecret,
        code,
        state,
      }),
      cache: "no-store",
    });
    const token = (await tokenRes.json()) as { access_token?: string };
    if (!token.access_token) return null;

    const meRes = await fetch("https://openapi.naver.com/v1/nid/me", {
      headers: { Authorization: `Bearer ${token.access_token}` },
      cache: "no-store",
    });
    const me = (await meRes.json()) as { resultcode?: string; response?: { id?: unknown } };
    const id = me.resultcode === "00" ? me.response?.id : null;
    return typeof id === "string" && id.length > 0 ? id : null;
  } catch {
    return null;
  }
}
