"use client";

// 홈 화면에 추가한 덕킵(앱)에서 맨 위에서 아래로 당기면 새로고침한다.
// 앱 모드(standalone)에는 브라우저의 당겨서 새로고침이 없어서(iOS·안드로이드 모두) 직접 만든다. 브라우저에서는 브라우저 것을 쓴다.
// - 새 배포가 나와 있으면 화면 전체를 새로 불러오고, 아니면 지금 화면의 내용만 다시 받는다(router.refresh)
// - 표시는 화면 위에 떠 있는 동그라미라 헤더·본문 위치는 움직이지 않는다
// - 시트·팝업 안이나 입력 중에는 동작하지 않는다
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useIsStandalone } from "@/lib/standalone";
import styles from "./pull-to-refresh.module.css";

const TRIGGER = 72; // 이만큼(손가락 이동 px) 당기면 새로고침
const MINE = process.env.NEXT_PUBLIC_BUILD_ID ?? "";

export function PullToRefresh() {
  const standalone = useIsStandalone();
  const router = useRouter();
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pending, startTransition] = useTransition();
  const start = useRef<{ x: number; y: number } | null>(null);
  const pullRef = useRef(0);

  useEffect(() => {
    if (!standalone) return;
    const blocked = (t: EventTarget | null) =>
      t instanceof Element && !!t.closest('[role="dialog"], [data-no-pull-refresh], input, textarea, select, [contenteditable="true"]');
    const onStart = (e: TouchEvent) => {
      if (busy || e.touches.length !== 1 || window.scrollY > 0 || blocked(e.target)) {
        start.current = null;
        return;
      }
      start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onMove = (e: TouchEvent) => {
      if (!start.current) return;
      const dy = e.touches[0].clientY - start.current.y;
      const dx = Math.abs(e.touches[0].clientX - start.current.x);
      // 옆으로 넘기는 동작이거나 위로 올리면 그만둔다
      if (dy <= 0 || dx > dy || window.scrollY > 0) {
        start.current = null;
        pullRef.current = 0;
        setPull(0);
        return;
      }
      pullRef.current = dy;
      setPull(dy);
    };
    const onEnd = () => {
      const go = start.current && pullRef.current >= TRIGGER;
      start.current = null;
      pullRef.current = 0;
      setPull(0);
      if (go) void refresh();
    };
    const refresh = async () => {
      setBusy(true);
      try {
        const res = await fetch(`/api/version?t=${Date.now()}`, { cache: "no-store" });
        const { id } = (await res.json()) as { id?: string };
        if (id && MINE && id !== MINE) {
          window.location.reload();
          return;
        }
      } catch {
        // 확인을 못 해도 내용은 다시 받는다
      }
      startTransition(() => router.refresh());
      window.setTimeout(() => setBusy(false), 600);
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    window.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [standalone, busy, router]);

  if (!standalone) return null;
  const spinning = busy || pending;
  if (!spinning && pull <= 8) return null;
  const progress = Math.min(pull / TRIGGER, 1);
  const offset = spinning ? 56 : Math.min(pull * 0.6, 72);
  return (
    <div
      className={styles.wrap}
      style={{ transform: `translate(-50%, ${offset}px)`, opacity: spinning ? 1 : progress }}
      role={spinning ? "status" : undefined}
      aria-label={spinning ? "새로고침 중" : undefined}
    >
      <svg className={spinning ? styles.spin : undefined} viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style={spinning ? undefined : { transform: `rotate(${progress * 270}deg)` }}>
        <path d="M20 12a8 8 0 1 1-2.34-5.66" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        {spinning ? null : <path d="M20 4v4h-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
    </div>
  );
}
