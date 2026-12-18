// 로그아웃. 링크(GET)로 열리면 미리 불러오기만으로도 로그아웃될 수 있어서 POST만 받는다.
import { NextResponse, type NextRequest } from "next/server";
import { createOperatorClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createOperatorClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/admin/login", request.url), { status: 303 });
}
