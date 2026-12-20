"use client";

// 바닥글의 "앱으로 추가하기". 홈 화면 덕킵(앱)에서는 보이지 않는다.
import { TextButton } from "@otbon/react";
import { useIsStandalone } from "@/lib/standalone";

export function InstallLink() {
  if (useIsStandalone()) return null;
  return (
    <TextButton href="/install" variant="neutral" size="sm">
      앱으로 추가하기
    </TextButton>
  );
}
