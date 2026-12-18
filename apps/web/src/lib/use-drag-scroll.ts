"use client";

// 마우스로 끌어서 가로로 넘기기(PC). 터치는 브라우저가 원래 해 주니 마우스만 다룬다.
// 부드럽게:
//   - 끄는 동안에는 스크롤 맞춤(scroll-snap)을 꺼서 칸마다 걸리며 끊기지 않게 한다
//   - 손을 떼면 끌던 속도만큼 미끄러지다 서서히 멈춘다(관성)
//   - 멈춘 뒤 맞춤 칸이 있으면 가장 가까운 칸으로 부드럽게 붙인다
// 조금이라도 끌었으면 손을 뗄 때의 클릭은 막는다(칩이 눌려 버리지 않게).
import { useEffect, type RefObject } from "react";

const THRESHOLD = 5;
/** 1ms에 남는 속도 비율(관성이 줄어드는 정도) */
const FRICTION = 0.95;
const MIN_SPEED = 0.02;
/** 너무 세게 던져도 끝까지 날아가지 않게(px/ms) */
const MAX_SPEED = 2.5;

export function useDragScroll(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let startX = 0;
    let startScroll = 0;
    let down = false;
    let moved = false;
    let raf = 0;
    // 최근 움직임으로 속도(px/ms)를 잰다
    let lastX = 0;
    let lastT = 0;
    let velocity = 0;

    const snapOff = () => {
      el.style.scrollSnapType = "none";
      el.style.scrollBehavior = "auto";
    };
    const snapBack = () => {
      // 맞춤 칸(scroll-snap-align이 있는 자식) 중 가장 가까운 곳으로 부드럽게
      const kids = [...el.children] as HTMLElement[];
      const snaps = kids.filter((k) => getComputedStyle(k).scrollSnapAlign.split(" ").some((v) => v !== "none"));
      if (snaps.length && !reduced) {
        const pad = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0;
        const max = el.scrollWidth - el.clientWidth;
        const box = el.getBoundingClientRect().left;
        const target = snaps
          .map((k) => Math.min(max, Math.max(0, el.scrollLeft + k.getBoundingClientRect().left - box - pad)))
          .reduce((a, b) => (Math.abs(b - el.scrollLeft) < Math.abs(a - el.scrollLeft) ? b : a));
        el.scrollTo({ left: target, behavior: "smooth" });
        window.setTimeout(() => {
          if (!down) el.style.scrollSnapType = "";
        }, 350);
      } else {
        el.style.scrollSnapType = "";
      }
      el.style.scrollBehavior = "";
      delete el.dataset.dragging;
    };

    const glide = () => {
      let prev = performance.now();
      const step = (t: number) => {
        const dt = Math.min(32, t - prev);
        prev = t;
        el.scrollLeft -= velocity * dt;
        velocity *= Math.pow(FRICTION, dt / 16);
        const atEdge = el.scrollLeft <= 0 || el.scrollLeft >= el.scrollWidth - el.clientWidth;
        if (Math.abs(velocity) > MIN_SPEED && !atEdge) raf = requestAnimationFrame(step);
        else snapBack();
      };
      raf = requestAnimationFrame(step);
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      cancelAnimationFrame(raf);
      down = true;
      moved = false;
      startX = lastX = e.clientX;
      lastT = e.timeStamp;
      velocity = 0;
      startScroll = el.scrollLeft;
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) < THRESHOLD) return;
      if (!moved) {
        moved = true;
        el.setPointerCapture(e.pointerId);
        el.dataset.dragging = "true";
        snapOff();
      }
      const dt = e.timeStamp - lastT;
      if (dt > 0) velocity = velocity * 0.6 + ((e.clientX - lastX) / dt) * 0.4;
      lastX = e.clientX;
      lastT = e.timeStamp;
      el.scrollLeft = startScroll - dx;
    };
    const onUp = (e: PointerEvent) => {
      if (!down) return;
      down = false;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      if (!moved) return;
      // 멈췄다가 뗐으면 관성 없이
      if (e.timeStamp - lastT > 80 || reduced) velocity = 0;
      velocity = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, velocity));
      if (Math.abs(velocity) > MIN_SPEED) glide();
      else snapBack();
    };
    // 끌고 난 뒤 생기는 클릭 한 번은 무시
    const onClick = (e: MouseEvent) => {
      if (!moved) return;
      moved = false;
      e.preventDefault();
      e.stopPropagation();
    };
    // 끌다가 이미지·링크가 브라우저 기본 끌기로 잡히지 않게
    const onDragStart = (e: DragEvent) => e.preventDefault();

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClick, true);
    el.addEventListener("dragstart", onDragStart);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("dragstart", onDragStart);
    };
  }, [ref]);
}
