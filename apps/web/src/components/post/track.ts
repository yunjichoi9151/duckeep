"use client";

// 방문·클릭 기록 보내기. 페이지를 떠나는 순간에도 빠지지 않도록 sendBeacon을 먼저 쓴다.
import { detectSource, type EventSource } from "@duckeep/shared";

const KEY = "duckeep:source";

/**
 * 처음 들어온 화면에서 유입 경로(utm_source·referrer)를 읽어 이 탭에만 기억해 둔다.
 * 홈으로 들어와 게시물로 옮겨 가면 주소의 utm_source가 사라지기 때문이다.
 * 사람을 알아보는 값이 아니라 "스레드" 같은 경로 이름만 남기고, 탭을 닫으면 지워진다(sessionStorage).
 * 기억한 뒤에는 주소창에서 utm_source를 지워, 공유되는 주소가 깔끔하게 남게 한다.
 */
export function rememberSource() {
  const url = new URL(window.location.href);
  const utm = url.searchParams.get("utm_source");
  try {
    if (!sessionStorage.getItem(KEY)) sessionStorage.setItem(KEY, detectSource(utm, document.referrer || null));
  } catch {
    // 저장소를 못 쓰는 브라우저면 그때그때 읽는다
  }
  if (utm !== null) {
    url.searchParams.delete("utm_source");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }
}

function currentSource(): EventSource {
  try {
    const saved = sessionStorage.getItem(KEY) as EventSource | null;
    if (saved) return saved;
  } catch {
    // 아래에서 바로 읽는다
  }
  const utm = new URLSearchParams(window.location.search).get("utm_source");
  return detectSource(utm, document.referrer || null);
}

export function track(event: { kind: "view" | "click"; postId: number; itemId?: number }) {
  const body = JSON.stringify({ ...event, source: currentSource() });
  if (!navigator.sendBeacon?.("/api/event", new Blob([body], { type: "application/json" }))) {
    void fetch("/api/event", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
  }
}
