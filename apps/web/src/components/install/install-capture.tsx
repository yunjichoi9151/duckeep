"use client";

// 설치 창 이벤트를 일찍 받아 둔다(레이아웃에 한 번).
import { useEffect } from "react";
import { captureInstallPrompt } from "@/lib/install";

let started = false;

export function InstallCapture() {
  useEffect(() => {
    if (started) return;
    started = true;
    captureInstallPrompt();
  }, []);
  return null;
}
