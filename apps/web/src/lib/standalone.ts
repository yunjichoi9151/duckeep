"use client";

// 홈 화면에 추가한 덕킵(앱)으로 열었는지. 앱으로 이미 쓰는 사람에게는 "앱으로 추가하기"를 보이지 않는다.
import { useSyncExternalStore } from "react";

function isStandalone(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

const noSubscribe = () => () => {};

/** 서버에서는 false(일단 보여 주고, 앱이면 화면이 뜬 뒤 숨긴다) */
export function useIsStandalone(): boolean {
  return useSyncExternalStore(noSubscribe, isStandalone, () => false);
}
