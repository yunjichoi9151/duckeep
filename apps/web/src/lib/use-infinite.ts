"use client";

// 무한 스크롤: 목록 끝의 표시(sentinel)가 화면에 들어오면 다음 묶음을 불러온다.
// 창(바텀 시트) 안처럼 안쪽에서 스크롤해도 동작한다(IntersectionObserver는 스크롤 조상의 잘림을 따진다).
import { useEffect, useRef, type RefObject } from "react";

export function useInfinite(ref: RefObject<HTMLElement | null>, enabled: boolean, onLoad: () => void) {
  const load = useRef(onLoad);
  useEffect(() => {
    load.current = onLoad;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && load.current(), { rootMargin: "0px 0px 400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, enabled]);
}
