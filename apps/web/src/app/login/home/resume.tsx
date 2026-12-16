"use client";

// 홈 화면 덕킵에서 로그인을 시작했다가 돌아왔을 때: "Safari에 번호가 나왔나요?" 안내
import { useSyncExternalStore } from "react";
import { Banner, TextButton } from "@otbon/react";
import { isIosHomeScreen, pendingHomeLogin } from "@/lib/home-login";

const noSubscribe = () => () => {};
const read = () => isIosHomeScreen() && pendingHomeLogin() !== null;

export function HomeLoginResume() {
  const show = useSyncExternalStore(noSubscribe, read, () => false);
  if (!show) return null;
  return (
    <Banner
      tone="info"
      title="로그인이 Safari에서 끝났나요?"
      description="Safari 화면에 나온 8자리 번호를 넣으면 여기서 로그인돼요."
      action={<TextButton href="/login/home">번호 입력하기</TextButton>}
    />
  );
}
