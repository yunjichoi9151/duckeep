"use client";

// 화면 어디서든 처리되지 않은 오류를 자동으로 기록한다(lib/report-error.ts). 화면에는 아무것도 그리지 않는다.
import { useEffect } from "react";
import { toast } from "@otbon/react";
import { reportClientError } from "@/lib/report-error";
import { isStaleAction, STALE_ACTION_MESSAGE } from "@/lib/stale-action";

export function ErrorReporter() {
  useEffect(() => {
    const onError = (e: ErrorEvent) => reportClientError(e.error ?? e.message, "window");
    const onRejection = (e: PromiseRejectionEvent) => {
      // 서버 동작을 부르고 따로 잡지 않은 곳(불러오기·미리보기 등)도 새 배포 뒤에는 조용히 멈추지 않고 알린다
      if (isStaleAction(e.reason)) {
        e.preventDefault();
        toast.show({ message: STALE_ACTION_MESSAGE, icon: "error" });
        return;
      }
      reportClientError(e.reason, "promise");
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
