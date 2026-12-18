// 관리자 로그인 메일의 "Sign in" 링크를 누르면 오는 곳.
// 링크에 담긴 일회용 코드를 로그인 쿠키로 바꾸고, 운영자 계정이 아니면 바로 로그아웃시킨다.
import { NextResponse, type NextRequest } from "next/server";
import { isAdminClaims, safeNextPath } from "@duckeep/shared";
import { createOperatorClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"), "/admin");

  if (code) {
    const supabase = await createOperatorClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data } = await supabase.auth.getClaims();
      if (isAdminClaims(data?.claims)) return NextResponse.redirect(`${origin}${next}`);
      await supabase.auth.signOut();
      return NextResponse.redirect(`${origin}/admin/login?error=not-admin`);
    }
  }

  // 링크가 만료됐거나, 링크를 요청한 브라우저와 다른 브라우저에서 열었을 때
  return NextResponse.redirect(`${origin}/admin/login?error=link`);
}
