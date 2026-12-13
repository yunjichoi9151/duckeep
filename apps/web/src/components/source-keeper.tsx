"use client";

// 어느 화면으로 들어오든 처음 한 번 유입 경로를 기억한다(track.ts 참고)
import { useEffect } from "react";
import { rememberSource } from "@/components/post/track";

export function SourceKeeper() {
  useEffect(() => rememberSource(), []);
  return null;
}
