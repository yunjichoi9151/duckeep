// 네이버 로그인을 마치고 돌아오는 곳.
// state를 확인하고 → 네이버 회원 번호를 받아 → 내부용 이메일의 Supabase 계정을 찾거나 만들고 → 일회용 값으로 바로 로그인 쿠키를 만든다.
// 계정 만들기·일회용 값 발급은 서버 비밀 키로만 할 수 있다. 사용자에게 메일은 가지 않는다.
import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { safeNextPath } from "@duckeep/shared";
import { afterSocialLogin } from "@/lib/auth-finish";
import { LOGIN_PROVIDERS } from "@/lib/login-config";
import { fetchNaverId, NAVER_STATE_COOKIE, naverAccountEmail } from "@/lib/naver-login";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const fail = (reason = "link") => NextResponse.redirect(`${origin}/login?error=${reason}`);
  if (!LOGIN_PROVIDERS.naver) return fail();

  const store = await cookies();
  const saved = store.get(NAVER_STATE_COOKIE)?.value;
  store.delete({ name: NAVER_STATE_COOKIE, path: "/auth/naver" });
  let expected: { state?: string; next?: string } = {};
  try {
    expected = saved ? JSON.parse(saved) : {};
  } catch {
    expected = {};
  }
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  // 사용자가 동의를 취소했거나, state가 다르면(다른 브라우저·위조) 로그인하지 않는다
  if (!code || !state || !expected.state || state !== expected.state) return fail();
  const next = safeNextPath(expected.next, "/me");

  const naverId = await fetchNaverId(code, state);
  if (!naverId) return fail();

  const email = naverAccountEmail(naverId);
  const admin = createAdminClient();
  // 처음이면 계정을 만든다. login: "naver"는 회원이 될 수 있는 로그인이라는 표시(사용자가 바꿀 수 없는 app_metadata)
  const { error: createError } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    app_metadata: { login: "naver" },
  });
  if (createError && createError.code !== "email_exists" && createError.status !== 422) return fail();

  const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = link?.properties?.hashed_token;
  if (linkError || !tokenHash) return fail();

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
  if (verifyError) return fail();

  return NextResponse.redirect(await afterSocialLogin(origin, next));
}
