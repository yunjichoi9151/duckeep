"use client";

// 앱으로 설치(홈 화면에 추가) 상태. 브라우저 전용.
// 안드로이드 크롬·PC 크롬/엣지는 설치 창을 띄울 수 있는 이벤트(beforeinstallprompt)를 한 번 주므로, 일찍 받아 두었다가
// "추가하기"를 누를 때 띄운다. 아이폰은 이 이벤트가 없어서 공유 버튼 → 홈 화면에 추가를 안내한다.
import { useSyncExternalStore } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

let deferred: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** 레이아웃에서 한 번 부른다(이벤트를 놓치지 않게) */
export function captureInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // 브라우저 기본 안내 대신 덕킵 안내에서 띄운다
    deferred = e as InstallEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    deferred = null;
    emit();
  });
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** 설치 창을 바로 띄울 수 있는지 */
export function useCanPromptInstall(): boolean {
  return useSyncExternalStore(subscribe, () => !!deferred && !installed, () => false);
}

export function useJustInstalled(): boolean {
  return useSyncExternalStore(subscribe, () => installed, () => false);
}

/** 설치 창 띄우기. 설치했으면 true */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const e = deferred;
  deferred = null; // 이벤트는 한 번만 쓸 수 있다
  emit();
  await e.prompt();
  const { outcome } = await e.userChoice;
  return outcome === "accepted";
}

// ───── 안내를 보여 줄 때 ─────
// 접속할 때마다 보여 준다. ✕(나중에)를 누르면 이번 접속(이 탭)에서만 숨긴다 — 탭을 닫고 다시 오면 또 뜬다.
// (전에는 2주 동안 숨겼는데, 앱으로 쓰게 하는 게 우선이라 바꿨다. 예전에 남은 2주 기록은 지운다)
const SNOOZE_KEY = "duckeep:install-snooze";

export function installSnoozed(): boolean {
  try {
    localStorage.removeItem(SNOOZE_KEY);
    return sessionStorage.getItem(SNOOZE_KEY) === "1";
  } catch {
    return false;
  }
}

export function snoozeInstall() {
  try {
    sessionStorage.setItem(SNOOZE_KEY, "1");
  } catch {
    // 무시
  }
}
