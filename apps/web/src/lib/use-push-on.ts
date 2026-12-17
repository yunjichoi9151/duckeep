"use client";

// 이 기기(브라우저)에서 푸시 알림을 받고 있는지: 권한이 허락됐고 구독이 있으면 true. 확인 전에는 null
import { useEffect, useState } from "react";

export function usePushOn(): boolean | null {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      if (typeof Notification === "undefined" || Notification.permission !== "granted" || !("serviceWorker" in navigator)) return false;
      const reg = await navigator.serviceWorker.getRegistration("/");
      return !!(await reg?.pushManager?.getSubscription());
    })()
      .catch(() => false)
      .then((v) => {
        if (alive) setOn(v);
      });
    return () => {
      alive = false;
    };
  }, []);
  return on;
}
