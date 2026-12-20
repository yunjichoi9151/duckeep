"use client";

// 화면을 옮길 때 맨 위에 가는 초록 막대. 누르자마자 반응이 보이게 한다.
// 내 정보·글쓰기처럼 로그인을 확인하느라 서버가 그려 줘야 넘어가는 화면은 1~2초 걸리는데, 그동안 아무 변화가 없으면 안 눌린 줄 알고 다시 누르게 된다.
// - 링크를 누르거나(같은 사이트, 다른 주소) 메뉴에서 이동하면 시작하고, 주소가 바뀌면 끝낸다
// - 0.15초 안에 끝나는 이동(이미 받아 둔 화면)에는 아예 보이지 않는다
// - 화면 위에 떠 있어서 헤더·본문 위치는 움직이지 않는다
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import styles from "./nav-progress.module.css";

const listeners = new Set<() => void>();
/** 코드로 이동할 때(router.push) 부른다 */
export function startNavProgress() {
  listeners.forEach((l) => l());
}

export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [phase, setPhase] = useState<"idle" | "run" | "done">("idle");
  const delay = useRef<number | null>(null);
  const safety = useRef<number | null>(null);
  const finishRef = useRef<() => void>(() => {});

  useEffect(() => {
    const start = () => {
      if (delay.current) return;
      delay.current = window.setTimeout(() => setPhase("run"), 150);
      safety.current = window.setTimeout(() => finish(), 12_000);
    };
    const finish = () => {
      if (delay.current) window.clearTimeout(delay.current);
      if (safety.current) window.clearTimeout(safety.current);
      delay.current = safety.current = null;
      setPhase((p) => (p === "run" ? "done" : "idle"));
    };
    const onClick = (e: MouseEvent) => {
      // Next 링크는 브라우저 이동을 막고(preventDefault) 직접 화면을 바꾼다. 막히지 않은 링크는 브라우저가 새로 불러오며 자기 표시를 한다
      if (!e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || a.target || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // 같은 화면·#이동
      start();
    };
    listeners.add(start);
    document.addEventListener("click", onClick);
    finishRef.current = finish;
    return () => {
      listeners.delete(start);
      document.removeEventListener("click", onClick);
    };
  }, []);

  // 주소가 바뀌면 끝
  useEffect(() => {
    finishRef.current();
  }, [pathname, search]);

  // 끝난 막대는 잠깐 꽉 찬 뒤 사라진다
  useEffect(() => {
    if (phase !== "done") return;
    const t = window.setTimeout(() => setPhase("idle"), 300);
    return () => window.clearTimeout(t);
  }, [phase]);

  if (phase === "idle") return null;
  return <div className={`${styles.bar} ${phase === "done" ? styles.done : styles.run}`} role="progressbar" aria-label="화면을 불러오는 중" />;
}
