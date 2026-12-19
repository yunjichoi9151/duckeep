"use client";

// 화면 어디서든 처리되지 않은 오류를 자동으로 기록한다(lib/report-error.ts). 화면에는 아무것도 그리지 않는다.
import { useEffect } from "react";
import { reportClientError } from "@/lib/report-error";

export function ErrorReporter() {
  useEffect(() => {
    const onError = (e: ErrorEvent) => reportClientError(e.error ?? e.message, "window");
    const onRejection = (e: PromiseRejectionEvent) => reportClientError(e.reason, "promise");
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
