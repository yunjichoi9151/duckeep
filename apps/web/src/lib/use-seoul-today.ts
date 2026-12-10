"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};
let todayCache: string | null = null;

/** 오늘 날짜(서울, "2026-12-10"). 서버에서 미리 그릴 때는 null이고 브라우저에서 채운다(기간 표시가 날마다 달라서) */
export function useSeoulToday(): string | null {
  return useSyncExternalStore(
    noSubscribe,
    () => (todayCache ??= new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date())),
    () => null,
  );
}
