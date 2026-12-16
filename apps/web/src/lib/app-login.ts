// 앱 로그인(PKCE). 웹 서버 로그인 흐름을 앱 안 브라우저로 쓰고, 결과를 일회용 코드로 앱에 넘긴다.
//   1) 앱: verifier(비밀 값)를 만들고 challenge = base64url(sha256(verifier))로 /auth/<서비스>/start?app=challenge&redirect=duckeep://auth 를 연다
//   2) 서버(콜백): 계정을 찾거나 만든 뒤 Supabase 일회용 로그인 값(token_hash)을 code와 묶어 app_login_codes에 2분간 둔다 → redirect?code=...
//   3) 앱: POST /api/app-login { code, verifier } → challenge가 맞으면 token_hash를 받아 supabase.auth.verifyOtp로 로그인한다
// code만 가로챈 다른 앱은 verifier가 없어 로그인하지 못한다. code는 해시로만 저장하고 한 번 쓰면 지운다.
import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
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

// ── 아이폰 홈 화면 웹앱 로그인(예비 경로) ─────────────────────────────────────
// 홈 화면 덕킵은 Safari와 쿠키가 따로라, 카카오톡·네이버 앱을 거친 로그인이 Safari에서 끝나면 홈 화면 덕킵은 로그인되지 않는다.
// (iOS 17.2부터는 Safari에서 로그인한 뒤 홈 화면에 추가하면 로그인이 같이 넘어가서, 이 경로는 그 밖의 경우를 위한 예비다)
//   1) 홈 화면 덕킵: verifier를 만들어 기기에 두고 /auth/<서비스>/start?home=<challenge>
//   2) 서버: state를 서명해서(쿠키 없이도 확인되게) 로그인 화면으로 보낸다
//   3) 콜백: 시작한 쿠키가 있으면(홈 화면 덕킵 안에서 끝남) 그대로 로그인.
//      쿠키가 없으면(Safari에서 끝남) 8자리 번호를 만들어 /login/home?code= 에 보여 준다
//   4) 홈 화면 덕킵: 그 번호를 입력하면 기기의 verifier와 함께 /api/home-login → 로그인
// 번호만 알아서는 로그인할 수 없다(시작한 기기의 verifier가 있어야 한다). 5분 뒤 만료, 한 번 쓰면 지운다.

const HOME_STATE_TTL_MS = 10 * 60 * 1000;

function stateKey(): Buffer {
  // 별도 환경변수를 늘리지 않으려고 서버 비밀 키에서 용도별 키를 뽑는다
  return createHash("sha256").update(`duckeep-home-login-state:${process.env.SUPABASE_SECRET_KEY ?? ""}`).digest();
}

const sign = (value: string) => createHmac("sha256", stateKey()).update(value).digest("base64url").slice(0, 32);

/** ?home=<challenge> 를 읽는다 */
export function readHomeChallenge(params: URLSearchParams): string | null {
  const challenge = params.get("home");
  return challenge && B64URL_43.test(challenge) ? challenge : null;
}

/** 쿠키 없이도 확인할 수 있는 state: h.<challenge>.<시각>.<서명> */
export function homeState(provider: string, challenge: string): string {
  const ts = Date.now().toString(36);
  return `h.${challenge}.${ts}.${sign(`${provider}.${challenge}.${ts}`)}`;
}

/** 서명이 맞고 10분 안이면 challenge */
export function verifyHomeState(provider: string, state: string): string | null {
  const m = /^h\.([A-Za-z0-9_-]{43})\.([0-9a-z]{1,12})\.([A-Za-z0-9_-]{32})$/.exec(state);
  if (!m) return null;
  const [, challenge, ts, sig] = m;
  const expected = Buffer.from(sign(`${provider}.${challenge}.${ts}`));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const at = parseInt(ts, 36);
  if (!Number.isFinite(at) || Date.now() - at > HOME_STATE_TTL_MS || at - Date.now() > 60_000) return null;
  return challenge;
}

const homeCodeHash = (code: string) => sha256hex(`home:${code}`);

/** 콜백(Safari에서 끝난 경우): 8자리 번호를 만들어 저장한다 */
export async function createHomeLoginCode(challenge: string, tokenHash: string): Promise<string | null> {
  const admin = createAdminClient();
  for (let i = 0; i < 3; i++) {
    const code = String(randomBytes(4).readUInt32BE(0) % 100_000_000).padStart(8, "0");
    const { error } = await admin.from("app_login_codes").insert({
      code_hash: homeCodeHash(code),
      challenge,
      token_hash: tokenHash,
      expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    });
    if (!error) return code;
  }
  return null;
}

/** 홈 화면 덕킵에서: 번호와 verifier를 확인하고 token_hash를 돌려준다. 맞든 틀리든 번호는 한 번만 쓴다 */
export async function redeemHomeLoginCode(code: string, verifier: string): Promise<string | null> {
  const digits = code.replace(/\D/g, "");
  if (!/^\d{8}$/.test(digits) || !/^[A-Za-z0-9_-]{43,128}$/.test(verifier)) return null;
  const { data } = await createAdminClient()
    .from("app_login_codes")
    .delete()
    .eq("code_hash", homeCodeHash(digits))
    .select("challenge, token_hash, expires_at")
    .maybeSingle();
  if (!data || Date.parse(data.expires_at) < Date.now()) return null;
  const expected = Buffer.from(data.challenge);
  const actual = Buffer.from(sha256b64url(verifier));
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  return data.token_hash;
}
