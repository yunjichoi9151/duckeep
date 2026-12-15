// Supabase를 거치는 로그인(지금은 스레드 자리만)을 마치고 돌아오는 곳. 일회용 코드를 로그인 쿠키로 바꾼다.
// 카카오·네이버는 /auth/kakao/callback, /auth/naver/callback이 받는다(lib/social-login.ts).
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@duckeep/shared";
import { afterSocialLogin } from "@/lib/auth-finish";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"), "/me");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(await afterSocialLogin(origin, next));
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
