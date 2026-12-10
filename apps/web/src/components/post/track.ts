"use client";

// 방문·클릭 기록 보내기. 페이지를 떠나는 순간에도 빠지지 않도록 sendBeacon을 먼저 쓴다.
import { detectSource } from "@duckeep/shared";

function currentSource() {
  const utm = new URLSearchParams(window.location.search).get("utm_source");
  return detectSource(utm, document.referrer || null);
}

export function track(event: { kind: "view" | "click"; postId: number; itemId?: number }) {
  const body = JSON.stringify({ ...event, source: currentSource() });
  if (!navigator.sendBeacon?.("/api/event", new Blob([body], { type: "application/json" }))) {
    void fetch("/api/event", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
  }
}
