"use client";

// 일정 화면 제목 오른쪽 알림 버튼(굿즈 자랑의 "내 굿즈 자랑하기"와 같은 자리).
// 이 기기에서 알림을 받고 있으면 초록 "알림 받는 중", 아니면 "관심 작품 일정 알림 받기". 둘 다 알림 화면으로 간다.
import { useEffect, useState } from "react";
import { Button } from "@otbon/react";
import { BellIcon } from "@/components/icons";

export function NotifyButton() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      if (typeof Notification === "undefined" || Notification.permission !== "granted" || !("serviceWorker" in navigator)) return;
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager?.getSubscription();
      if (alive) setOn(!!sub);
    })().catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return on ? (
    <Button href="/notifications" variant="secondary" size="sm" iconStart={<BellIcon />}>
      알림 받는 중
    </Button>
  ) : (
    <Button href="/notifications" variant="outline" size="sm" iconStart={<BellIcon />}>
      관심 작품 일정 알림 받기
    </Button>
  );
}
