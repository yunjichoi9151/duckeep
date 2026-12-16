// 앱 로그인 마무리: { code, verifier } → { token_hash }. 자세한 흐름은 lib/app-login.ts
import { NextResponse, type NextRequest } from "next/server";
import { redeemAppLoginCode } from "@/lib/app-login";

export async function POST(request: NextRequest) {
  let body: { code?: unknown; verifier?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (typeof body.code !== "string" || typeof body.verifier !== "string") {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const tokenHash = await redeemAppLoginCode(body.code, body.verifier);
  if (!tokenHash) return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  return NextResponse.json({ token_hash: tokenHash }, { headers: { "Cache-Control": "no-store" } });
}
