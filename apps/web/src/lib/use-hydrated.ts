"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/** 브라우저에서 화면이 살아난 뒤(hydration 뒤)면 true. 서버가 그린 첫 화면에서는 false */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
}
