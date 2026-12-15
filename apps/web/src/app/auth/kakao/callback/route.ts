import type { NextRequest } from "next/server";
import { finishSocialLogin } from "@/lib/social-login";

export function GET(request: NextRequest) {
  return finishSocialLogin("kakao", request);
}
