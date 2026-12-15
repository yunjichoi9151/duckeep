import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // 로그인을 쓰는 곳: 관리자 화면, 회원 화면(내 정보·가입 마무리·일정 올리기·고치기·자랑하기)
  matcher: ["/admin", "/admin/:path*", "/me", "/me/:path*", "/welcome", "/schedule/new", "/schedule/:id/edit", "/brag/new"],
};
