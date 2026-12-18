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

// ───── 안내를 보여 줄 때(너무 자주 묻지 않게) ─────
const VISIT_KEY = "duckeep:visit-days";
const SNOOZE_KEY = "duckeep:install-snooze";

/** 들어온 날 수 세기(같은 날은 한 번). 최근 30일만 둔다 */
export function recordVisitDay() {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const days: string[] = JSON.parse(localStorage.getItem(VISIT_KEY) ?? "[]");
    if (!days.includes(today)) localStorage.setItem(VISIT_KEY, JSON.stringify([...days, today].slice(-30)));
  } catch {
    // 저장이 막힌 브라우저
  }
}

export function visitDays(): number {
  try {
    return (JSON.parse(localStorage.getItem(VISIT_KEY) ?? "[]") as string[]).length;
  } catch {
    return 0;
  }
}

/** "나중에"를 누른 횟수와 다시 보여 줄 때. 2주 뒤 다시, 세 번 넘기면 더 묻지 않는다 */
export function installSnoozed(): boolean {
  try {
    const s = JSON.parse(localStorage.getItem(SNOOZE_KEY) ?? "null") as { until: number; count: number } | null;
    return !!s && (s.count >= 3 || Date.now() < s.until);
  } catch {
    return false;
  }
}

export function snoozeInstall() {
  try {
    const s = JSON.parse(localStorage.getItem(SNOOZE_KEY) ?? "null") as { count: number } | null;
    localStorage.setItem(SNOOZE_KEY, JSON.stringify({ until: Date.now() + 14 * 86400_000, count: (s?.count ?? 0) + 1 }));
  } catch {
    // 무시
  }
}
