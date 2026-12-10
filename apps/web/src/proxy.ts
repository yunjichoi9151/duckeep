import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // 로그인이 필요한 곳은 관리자 화면뿐이다.
  matcher: ["/admin", "/admin/:path*"],
};
