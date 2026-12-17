"use client";

// 홈 화면에 추가한 덕킵을 처음 열었을 때: 알림 켜기 안내. 한 번 닫으면 이 기기에서는 다시 안 보인다
import { useState, useSyncExternalStore } from "react";
import { Banner, TextButton } from "@otbon/react";

const KEY = "duckeep:notify-nudge-closed";
const noSubscribe = () => () => {};

function shouldShow(): boolean {
  const standalone =
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (!standalone || !("Notification" in window) || !("PushManager" in window)) return false;
  if (Notification.permission !== "default") return false;
  try {
    return localStorage.getItem(KEY) !== "1";
  } catch {
    return true;
  }
}

export function NotificationNudge() {
  const initial = useSyncExternalStore(noSubscribe, shouldShow, () => false);
  const [closed, setClosed] = useState(false);
  if (!initial || closed) return null;
  return (
    <Banner
      tone="info"
      title="관심 작품 일정 알림을 켜 보세요"
      description="새 일정이 올라오면 바로, 아침 9시 브리핑과 티켓팅 10분 전에도 알려 드려요."
      action={<TextButton href="/notifications/settings">알림 켜기</TextButton>}
      onClose={() => {
        setClosed(true);
        try {
          localStorage.setItem(KEY, "1");
        } catch {
          // 무시
        }
      }}
    />
  );
}
