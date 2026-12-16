// 아이폰 홈 화면 덕킵 로그인 마무리: { code(8자리), verifier } → 이 기기(홈 화면 덕킵)에 로그인 쿠키를 만든다.
// 흐름은 lib/app-login.ts 아래쪽 설명
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@duckeep/shared";
import { redeemHomeLoginCode } from "@/lib/app-login";
import { afterSocialLogin } from "@/lib/auth-finish";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  let body: { code?: unknown; verifier?: unknown; next?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (typeof body.code !== "string" || typeof body.verifier !== "string") {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const tokenHash = await redeemHomeLoginCode(body.code, body.verifier);
  if (!tokenHash) return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
  if (error) return NextResponse.json({ error: "link" }, { status: 400 });
  const { origin } = request.nextUrl;
  const target = await afterSocialLogin(origin, safeNextPath(typeof body.next === "string" ? body.next : null, "/notifications"));
  return NextResponse.json({ redirect: target.replace(origin, "") || "/" }, { headers: { "Cache-Control": "no-store" } });
}
