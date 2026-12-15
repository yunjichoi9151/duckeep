import type { NextRequest } from "next/server";
import { startSocialLogin } from "@/lib/social-login";

export function GET(request: NextRequest) {
  return startSocialLogin("kakao", request);
}
