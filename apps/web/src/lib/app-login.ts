// 앱 로그인(PKCE). 웹 서버 로그인 흐름을 앱 안 브라우저로 쓰고, 결과를 일회용 코드로 앱에 넘긴다.
//   1) 앱: verifier(비밀 값)를 만들고 challenge = base64url(sha256(verifier))로 /auth/<서비스>/start?app=challenge&redirect=duckeep://auth 를 연다
//   2) 서버(콜백): 계정을 찾거나 만든 뒤 Supabase 일회용 로그인 값(token_hash)을 code와 묶어 app_login_codes에 2분간 둔다 → redirect?code=...
//   3) 앱: POST /api/app-login { code, verifier } → challenge가 맞으면 token_hash를 받아 supabase.auth.verifyOtp로 로그인한다
// code만 가로챈 다른 앱은 verifier가 없어 로그인하지 못한다. code는 해시로만 저장하고 한 번 쓰면 지운다.
import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export type AppLoginStart = { challenge: string; redirect: string };

const B64URL_43 = /^[A-Za-z0-9_-]{43}$/;
/** 앱으로 돌아갈 주소. 덕킵 앱(duckeep://)과 개발 중 Expo Go(exp://)만 받는다 */
const APP_REDIRECT = /^(duckeep|exp|exps):\/\/[^\s]{0,200}$/;

/** ?app=&redirect= 를 읽는다. 앱 로그인이 아니거나 값이 이상하면 null */
export function readAppLoginStart(params: URLSearchParams): AppLoginStart | null {
  const challenge = params.get("app");
  const redirect = params.get("redirect");
  if (!challenge || !redirect) return null;
  if (!B64URL_43.test(challenge) || !APP_REDIRECT.test(redirect)) return null;
  return { challenge, redirect };
}

/** 앱 주소에 결과를 붙인다(duckeep://auth?code=...) */
export function appRedirect(redirect: string, values: Record<string, string>): string {
  const url = new URL(redirect);
  for (const [k, v] of Object.entries(values)) url.searchParams.set(k, v);
  return url.toString();
}

const sha256hex = (v: string) => createHash("sha256").update(v).digest("hex");
const sha256b64url = (v: string) => createHash("sha256").update(v).digest("base64url");

/** 콜백에서: 일회용 코드를 만들어 저장하고 돌려준다. 실패하면 null */
export async function createAppLoginCode(challenge: string, tokenHash: string): Promise<string | null> {
  const code = randomBytes(32).toString("base64url");
  const { error } = await createAdminClient()
    .from("app_login_codes")
    .insert({ code_hash: sha256hex(code), challenge, token_hash: tokenHash });
  return error ? null : code;
}

/** /api/app-login에서: 코드와 verifier를 확인하고 token_hash를 돌려준다. 맞든 틀리든 코드는 한 번만 쓴다 */
export async function redeemAppLoginCode(code: string, verifier: string): Promise<string | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(code) || !/^[A-Za-z0-9_-]{43,128}$/.test(verifier)) return null;
  const admin = createAdminClient();
  const { data } = await admin
    .from("app_login_codes")
    .delete()
    .eq("code_hash", sha256hex(code))
    .select("challenge, token_hash, expires_at")
    .maybeSingle();
  if (!data || Date.parse(data.expires_at) < Date.now()) return null;
  const expected = Buffer.from(data.challenge);
  const actual = Buffer.from(sha256b64url(verifier));
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  return data.token_hash;
}
