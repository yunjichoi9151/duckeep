// 카카오·스레드 로그인을 마치고 돌아오는 곳. 일회용 코드를 로그인 쿠키로 바꾼다.
// 활동명을 아직 안 정했으면 가입 마무리(/welcome)로, 정지된 회원이면 로그아웃시키고 알려 준다.
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@duckeep/shared";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"), "/me");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data } = await supabase.auth.getClaims();
      const id = data?.claims?.sub;
      const { data: profile } = id
        ? await supabase.from("profiles").select("banned_at").eq("id", id).maybeSingle()
        : { data: null };
      if (!profile) return NextResponse.redirect(`${origin}/welcome?next=${encodeURIComponent(next)}`);
      if (profile.banned_at) {
        await supabase.auth.signOut();
        return NextResponse.redirect(`${origin}/login?error=banned`);
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
