import type { BadgeTone } from "@otbon/react";
import type { Enums } from "@duckeep/shared";

/** 화면에 보이는 상태. "예약"은 공개 상태인데 공개 시각이 아직 안 된 것 */
export type ViewStatus = Enums<"post_status"> | "scheduled";

export const STATUS_LABEL: Record<ViewStatus, string> = { draft: "초안", published: "공개", hidden: "숨김", scheduled: "예약" };
export const STATUS_TONE: Record<ViewStatus, BadgeTone> = { draft: "neutral", published: "success", hidden: "warning", scheduled: "info" };

export function viewStatus(status: Enums<"post_status">, publishedAt: string | null, now: number): ViewStatus {
  return status === "published" && publishedAt && Date.parse(publishedAt) > now ? "scheduled" : status;
}

/** "2026-12-12T11:00:00Z" → "12월 12일 (토) 20:00" (서울) */
export function formatSeoulDateTime(iso: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

/** 지금 시각 기준 상태(서버에서 요청마다 계산) */
export function statusNow(status: Enums<"post_status">, publishedAt: string | null): ViewStatus {
  return viewStatus(status, publishedAt, Date.now());
}
