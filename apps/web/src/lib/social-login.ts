// 카카오·네이버 로그인. 덕킵 서버가 직접 받아 Supabase 계정과 잇는다.
// - 카카오: Supabase의 기본 카카오 로그인은 이메일·프로필 사진·닉네임을 늘 요청해서(이메일은 비즈 앱 전환이 필요) 쓰지 않는다
// - 네이버: Supabase가 기본으로 지원하지 않고, 회원 번호가 한 겹 감싸져 와서(response.id) 직접 추가 기능으로도 읽지 못한다
// 흐름:
//   1) /auth/<서비스>/start: 위조 방지 값(state)을 쿠키에 두고 그 서비스의 로그인 화면으로 보낸다
//   2) /auth/<서비스>/callback: state를 확인하고, 코드를 토큰으로 바꿔 회원 번호만 받는다
//   3) 회원 번호를 해시한 내부용 이메일의 Supabase 계정을 찾거나 만들고, 일회용 값으로 바로 로그인 쿠키를 만든다
// 앱(apps/mobile)은 같은 흐름을 앱 안 브라우저로 연다(?app=<challenge>&redirect=duckeep://auth).
//   이때 3)에서 로그인 쿠키 대신 일회용 코드를 만들어 앱 주소로 돌려주고, 앱은 /api/app-login에서 코드를 로그인 값으로 바꾼다(lib/app-login.ts).
// 아이폰 홈 화면 덕킵은 ?home=<challenge>로 시작한다. Safari에서 끝나면 번호로 넘겨준다(lib/app-login.ts 아래쪽).
// 이름·별명·사진·이메일은 받지도 저장하지도 않는다. Supabase의 "새 가입 허용"은 꺼 둔 채로 동작한다(서버 비밀 키로 계정을 만든다).
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { safeNextPath } from "@duckeep/shared";
import {
  appRedirect,
  createAppLoginCode,
  createHomeLoginCode,
  homeState,
  readAppLoginStart,
  readHomeChallenge,
  verifyHomeState,
  type AppLoginStart,
} from "@/lib/app-login";
import { afterSocialLogin } from "@/lib/auth-finish";
import { LOGIN_PROVIDERS } from "@/lib/login-config";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type SocialProvider = "kakao" | "naver";

type ProviderSpec = {
  enabled: () => boolean;
  clientId: () => string | undefined;
  clientSecret: () => string | undefined;
  authorizeUrl: string;
  tokenUrl: string;
  meUrl: string;
  /** 사용자 정보 응답에서 회원 번호를 꺼낸다 */
  readId: (me: unknown) => string | null;
};

const PROVIDERS: Record<SocialProvider, ProviderSpec> = {
  kakao: {
    enabled: () => LOGIN_PROVIDERS.kakao,
    clientId: () => process.env.KAKAO_LOGIN_CLIENT_ID,
    clientSecret: () => process.env.KAKAO_LOGIN_CLIENT_SECRET,
    authorizeUrl: "https://kauth.kakao.com/oauth/authorize",
    tokenUrl: "https://kauth.kakao.com/oauth/token",
    meUrl: "https://kapi.kakao.com/v2/user/me",
    readId: (me) => {
      const id = (me as { id?: unknown } | null)?.id;
      return typeof id === "number" || (typeof id === "string" && id) ? String(id) : null;
    },
  },
  naver: {
    enabled: () => LOGIN_PROVIDERS.naver,
    clientId: () => process.env.NAVER_LOGIN_CLIENT_ID,
    clientSecret: () => process.env.NAVER_LOGIN_CLIENT_SECRET,
    authorizeUrl: "https://nid.naver.com/oauth2.0/authorize",
    tokenUrl: "https://nid.naver.com/oauth2.0/token",
    meUrl: "https://openapi.naver.com/v1/nid/me",
    readId: (me) => {
      const m = me as { resultcode?: string; response?: { id?: unknown } } | null;
      const id = m?.resultcode === "00" ? m.response?.id : null;
      return typeof id === "string" && id ? id : null;
    },
  },
};

const stateCookie = (p: SocialProvider) => `duckeep_${p}_state`;
const callbackUrl = (origin: string, p: SocialProvider) => `${origin}/auth/${p}/callback`;

/** 회원 번호로 만든 내부용 이메일. 덕킵 도메인 아래라 메일이 오가지 않고, 회원 번호는 드러나지 않는다 */
export function socialAccountEmail(provider: SocialProvider, id: string): string {
  const hash = createHash("sha256").update(`${provider}:${id}`).digest("hex").slice(0, 40);
  return `${provider[0]}-${hash}@${provider}-login.duckeep.com`;
}

/** /auth/<서비스>/start */
export async function startSocialLogin(provider: SocialProvider, request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const spec = PROVIDERS[provider];
  const clientId = spec.clientId();
  const app = readAppLoginStart(searchParams);
  if (!spec.enabled() || !clientId || !spec.clientSecret()) {
    return NextResponse.redirect(app ? appRedirect(app.redirect, { error: "link" }) : `${origin}/login?error=link`);
  }

  const next = safeNextPath(searchParams.get("next"), "/me");
  const home = app ? null : readHomeChallenge(searchParams);
  const state = home ? homeState(provider, home) : randomBytes(24).toString("base64url");
  const url = new URL(spec.authorizeUrl);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", callbackUrl(origin, provider));
  url.searchParams.set("state", state);

  const res = NextResponse.redirect(url);
  res.cookies.set(stateCookie(provider), JSON.stringify({ state, next, app }), {
    httpOnly: true,
    secure: origin.startsWith("https://"),
    sameSite: "lax",
    path: `/auth/${provider}`,
    maxAge: 600,
  });
  return res;
}

async function fetchProviderId(provider: SocialProvider, origin: string, code: string, state: string): Promise<string | null> {
  const spec = PROVIDERS[provider];
  try {
    const tokenRes = await fetch(spec.tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: spec.clientId() ?? "",
        client_secret: spec.clientSecret() ?? "",
        redirect_uri: callbackUrl(origin, provider),
        code,
        state,
      }),
      cache: "no-store",
    });
    const token = (await tokenRes.json()) as { access_token?: string };
    if (!token.access_token) return null;
    const meRes = await fetch(spec.meUrl, { headers: { Authorization: `Bearer ${token.access_token}` }, cache: "no-store" });
    return spec.readId(await meRes.json());
  } catch {
    return null;
  }
}

/** /auth/<서비스>/callback */
export async function finishSocialLogin(provider: SocialProvider, request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;

  const store = await cookies();
  const saved = store.get(stateCookie(provider))?.value;
  store.delete({ name: stateCookie(provider), path: `/auth/${provider}` });
  let expected: { state?: string; next?: string; app?: AppLoginStart | null } = {};
  try {
    expected = saved ? JSON.parse(saved) : {};
  } catch {
    expected = {};
  }
  // 앱에서 시작했으면 실패도 앱 주소로 돌려보낸다(앱 안 브라우저가 닫히도록)
  const app = expected.app ? readAppLoginStart(new URLSearchParams({ app: expected.app.challenge ?? "", redirect: expected.app.redirect ?? "" })) : null;
  const fail = () => NextResponse.redirect(app ? appRedirect(app.redirect, { error: "link" }) : `${origin}/login?error=link`);
  if (!PROVIDERS[provider].enabled()) return fail();
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  // 시작한 쿠키가 없는데 홈 화면 덕킵에서 시작한 서명된 state면: Safari에서 끝난 것. 번호로 넘겨준다
  const homeChallenge = !expected.state && state ? verifyHomeState(provider, state) : null;
  // 사용자가 동의를 취소했거나, state가 다르면(다른 브라우저·위조) 로그인하지 않는다
  if (!code || !state) return fail();
  if (!homeChallenge && (!expected.state || state !== expected.state)) return fail();
  const next = safeNextPath(expected.next, "/me");

  const providerId = await fetchProviderId(provider, origin, code, state);
  if (!providerId) return fail();

  const email = socialAccountEmail(provider, providerId);
  const admin = createAdminClient();
  // 처음이면 계정을 만든다. login은 회원이 될 수 있는 로그인이라는 표시(사용자가 바꿀 수 없는 app_metadata)
  const { error: createError } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    app_metadata: { login: provider },
  });
  if (createError && createError.code !== "email_exists" && createError.status !== 422) return fail();

  const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = link?.properties?.hashed_token;
  if (linkError || !tokenHash) return fail();

  // 앱: 로그인 쿠키 대신 일회용 코드를 앱으로 넘긴다. 정지 회원·가입 마무리 확인은 앱이 로그인한 뒤에 한다
  if (app) {
    const appCode = await createAppLoginCode(app.challenge, tokenHash);
    return NextResponse.redirect(appCode ? appRedirect(app.redirect, { code: appCode }) : appRedirect(app.redirect, { error: "link" }));
  }

  // 홈 화면 덕킵에서 시작했는데 Safari에서 끝남: 로그인 쿠키를 Safari에 만들지 않고, 홈 화면 덕킵에 입력할 번호를 보여 준다
  if (homeChallenge) {
    const homeCode = await createHomeLoginCode(homeChallenge, tokenHash);
    return NextResponse.redirect(homeCode ? `${origin}/login/home?code=${homeCode}` : `${origin}/login?error=link`);
  }

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
  if (verifyError) return fail();

  return NextResponse.redirect(await afterSocialLogin(origin, next));
}
