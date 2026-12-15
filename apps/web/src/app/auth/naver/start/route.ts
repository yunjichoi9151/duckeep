// 네이버 로그인 시작: 위조 방지 값(state)과 돌아갈 곳을 10분짜리 쿠키에 두고 네이버 로그인 화면으로 보낸다.
import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@duckeep/shared";
import { LOGIN_PROVIDERS } from "@/lib/login-config";
import { NAVER_STATE_COOKIE, naverAuthorizeUrl } from "@/lib/naver-login";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"), "/me");
  const state = randomBytes(24).toString("base64url");
  const url = LOGIN_PROVIDERS.naver ? naverAuthorizeUrl(state, `${origin}/auth/naver/callback`) : null;
  if (!url) return NextResponse.redirect(`${origin}/login?error=link`);

  const res = NextResponse.redirect(url);
  res.cookies.set(NAVER_STATE_COOKIE, JSON.stringify({ state, next }), {
    httpOnly: true,
    secure: origin.startsWith("https://"),
    sameSite: "lax",
    path: "/auth/naver",
    maxAge: 600,
  });
  return res;
}
