"use client";

// 방문·조회·클릭·길찾기 기록 보내기. 페이지를 떠나는 순간에도 빠지지 않도록 sendBeacon을 먼저 쓴다.
import { detectSource, pageKind, type EventPage, type EventSource } from "@duckeep/shared";

const KEY = "duckeep:source";
const VISITED = "duckeep:visited";

/**
 * 처음 들어온 화면에서 유입 경로(utm_source·referrer)를 읽어 이 탭에만 기억해 둔다.
 * 홈으로 들어와 게시물로 옮겨 가면 주소의 utm_source가 사라지기 때문이다.
 * 사람을 알아보는 값이 아니라 "스레드" 같은 경로 이름만 남기고, 탭을 닫으면 지워진다(sessionStorage).
 * 기억한 뒤에는 주소창에서 utm_source를 지워, 공유되는 주소가 깔끔하게 남게 한다.
 */
export function rememberSource() {
  const url = new URL(window.location.href);
  const utm = url.searchParams.get("utm_source");
  let firstInTab = false;
  try {
    if (!sessionStorage.getItem(KEY)) sessionStorage.setItem(KEY, detectSource(utm, document.referrer || null));
    if (!sessionStorage.getItem(VISITED)) {
      sessionStorage.setItem(VISITED, "1");
      firstInTab = true;
    }
  } catch {
    // 저장소를 못 쓰는 브라우저면 유입 경로는 그때그때 읽고, 방문은 여러 번 셀 수 있어 세지 않는다
  }
  // 방문은 탭마다 한 번만 센다(같은 사람이 다른 탭이나 다음 날 다시 오면 또 센다). 관리 화면은 세지 않는다
  if (firstInTab && !url.pathname.startsWith("/admin")) track({ kind: "visit", page: pageKind(url.pathname) });
  if (utm !== null) {
    url.searchParams.delete("utm_source");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }
}

function isStandalone(): boolean {
  return window.matchMedia?.("(display-mode: standalone)").matches === true || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function currentSource(): EventSource {
  // 홈 화면 덕킵(앱)으로 열었으면 "앱"(앱에는 들어온 곳이 따로 없다)
  if (isStandalone()) return "app";
  try {
    const saved = sessionStorage.getItem(KEY) as EventSource | null;
    if (saved) return saved;
  } catch {
    // 아래에서 바로 읽는다
  }
  const utm = new URLSearchParams(window.location.search).get("utm_source");
  return detectSource(utm, document.referrer || null);
}

type TrackEvent =
  | { kind: "view"; postId: number }
  | { kind: "view"; scheduleId: number }
  | { kind: "click"; postId: number; itemId: number }
  | { kind: "click"; scheduleId: number }
  | { kind: "visit"; page: EventPage }
  | { kind: "route"; placeId: number; scheduleId?: number }
  | { kind: "save"; postId?: number; scheduleId?: number }
  | { kind: "favorite"; tag: string }
  | { kind: "calendar"; scheduleId: number }
  | { kind: "market"; bragId: number; market: "mercaring" | "bunjang"; query: string };

// 같은 기록이 아주 짧은 사이에 두 번 나가면(화면이 두 번 그려짐 등) 한 번만 보낸다. 이 탭 안에서만 비교한다
// (서버에서 내용만 보고 거르면 다른 사람이 같은 일정을 동시에 봐도 한 번으로 세어진다)
const DEDUPE_MS = 3000;
const sent = new Map<string, number>();

export function track(event: TrackEvent) {
  const key = JSON.stringify(event);
  const now = Date.now();
  for (const [k, t] of sent) if (now - t > DEDUPE_MS) sent.delete(k);
  if (sent.has(key)) return;
  sent.set(key, now);
  const body = JSON.stringify({ ...event, source: currentSource() });
  if (!navigator.sendBeacon?.("/api/event", new Blob([body], { type: "application/json" }))) {
    void fetch("/api/event", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
  }
}
