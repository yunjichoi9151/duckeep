"use client";

// 사진 칸(순서 바꾸기 되는 판). 옷본 FileUpload(image)와 같은 모양(같은 class)을 쓰고, 사진 순서를 끌어서 바꿀 수 있게 했다.
// 옷본 FileUpload에는 순서 바꾸기가 없어 덕킵에서 따로 만든다(docs/otbon-feedback.md).
//   - 마우스: 사진을 잡고 끌면 바로 자리가 바뀐다
//   - 터치: 사진을 잠깐 길게 누른 뒤 끈다(그냥 밀면 화면이 스크롤된다)
//   - 키보드: 사진에 초점을 두고 ←/→ 로 옮긴다
//   - 첫 사진이 대표. 파일을 칸 위로 끌어 놓아도, 복사한 이미지를 붙여넣어도(⌘V/Ctrl+V) 올라간다
// 부드럽게: 잡은 사진은 손가락·마우스를 그대로 따라오고(transform), 자리를 비켜 주는 사진들은
// 원래 자리에서 새 자리로 미끄러진다(FLIP). 손을 떼면 잡은 사진이 제자리로 내려앉는다.
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { FileUploadItem } from "@otbon/react";
import { CloseIcon, PhotoIcon } from "@/components/icons";
import { isPhotoFile, PHOTO_ACCEPT } from "@/lib/brag-image";
import { usePasteFiles } from "@/lib/use-paste-files";
import styles from "./photo-field.module.css";

type Props = {
  label: string;
  items: FileUploadItem[];
  onSelect: (files: File[]) => void;
  onRemove: (id: string) => void;
  onMove: (from: number, to: number) => void;
  maxCount: number;
  isDisabled?: boolean;
  /** 첫 사진에 "대표" 표시 */
  coverBadge?: boolean;
};

const HOLD_MS = 250;
const EASE = "transform 200ms cubic-bezier(0.2, 0, 0, 1)";

/** 칸의 transform·transition을 바꾼다(transition을 주지 않으면 그대로) */
function paint(el: HTMLElement, transform: string, transition?: string) {
  if (transition !== undefined) el.style.transition = transition;
  el.style.transform = transform;
}
const SLOP = 8;

export function PhotoField({ label, items, onSelect, onRemove, onMove, maxCount, isDisabled = false, coverBadge = true }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const drag = useRef<{
    id: string;
    pointerId: number;
    x: number;
    y: number;
    /** 잡았을 때 그 칸의 레이아웃 자리(offset) */
    ox: number;
    oy: number;
    /** 마지막 포인터 위치 */
    px: number;
    py: number;
    active: boolean;
    timer: number | null;
  } | null>(null);
  const tiles = useRef(new Map<string, HTMLLIElement>());
  const prevPos = useRef(new Map<string, { x: number; y: number }>());
  const raf = useRef(0);
  const reduced = useRef(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [fileOver, setFileOver] = useState(false);
  const full = items.length >= maxCount;
  // 복사한 이미지 붙여넣기(PC에서 캡처·다른 사이트 이미지를 바로 넣기)
  const pasteRef = usePasteFiles<HTMLDivElement>((files) => {
    const images = files.filter(isPhotoFile);
    if (images.length) onSelect(images.slice(0, Math.max(0, maxCount - items.length)));
  }, !isDisabled && !full);

  // 터치로 끄는 동안에는 화면이 스크롤되지 않게(passive가 아닌 리스너여야 막을 수 있다)
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const block = (e: TouchEvent) => {
      if (drag.current?.active) e.preventDefault();
    };
    el.addEventListener("touchmove", block, { passive: false });
    return () => el.removeEventListener("touchmove", block);
  }, []);

  // 끄는 동안 창 전체에서 움직임을 받는다(자리가 바뀌며 칸이 다시 놓여도 끊기지 않게). 최신 목록은 ref로 본다
  const latest = useRef({ items, onMove });
  useEffect(() => {
    latest.current = { items, onMove };
  });
  const indexOf = (id: string) => latest.current.items.findIndex((p) => p.id === id);
  // 창에 붙이는 리스너는 한 번 만든 같은 함수여야 뗄 수 있다
  const handlers = useRef<{ move: (e: PointerEvent) => void; end: () => void }>({ move: () => {}, end: () => {} });
  const [{ winMove, winEnd }] = useState(() => ({
    winMove: (e: PointerEvent) => handlers.current.move(e),
    winEnd: () => handlers.current.end(),
  }));
  useEffect(() => () => winEnd(), [winEnd]);

  /** 잡은 사진을 포인터 위치로(레이아웃 자리가 바뀌어도 포인터 아래에 그대로 있게) */
  function follow() {
    const d = drag.current;
    const el = d && tiles.current.get(d.id);
    if (!d || !el || !d.active) return;
    const dx = d.px - d.x - (el.offsetLeft - d.ox);
    const dy = d.py - d.y - (el.offsetTop - d.oy);
    paint(el, `translate(${dx}px, ${dy}px) scale(1.06)`);
  }

  function start(id: string) {
    const d = drag.current;
    const el = tiles.current.get(id);
    if (!d || !el) return;
    d.active = true;
    d.ox = el.offsetLeft;
    d.oy = el.offsetTop;
    paint(el, "", "none");
    setDragId(id);
    navigator.vibrate?.(10);
  }

  // 순서가 바뀌면 비켜 주는 사진들을 원래 자리에서 새 자리로 미끄러뜨린다(FLIP)
  useLayoutEffect(() => {
    const now = new Map<string, { x: number; y: number }>();
    for (const [id, el] of tiles.current) {
      if (!el.isConnected) {
        tiles.current.delete(id);
        continue;
      }
      const pos = { x: el.offsetLeft, y: el.offsetTop };
      now.set(id, pos);
      const before = prevPos.current.get(id);
      if (drag.current?.active && drag.current.id === id) continue;
      if (!before || reduced.current || (before.x === pos.x && before.y === pos.y)) continue;
      paint(el, `translate(${before.x - pos.x}px, ${before.y - pos.y}px)`, "none");
      void el.offsetWidth; // 지금 자리를 적용한 뒤에
      paint(el, "", EASE);
    }
    prevPos.current = now;
    follow();
  });

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  function onPointerDown(e: ReactPointerEvent<HTMLLIElement>, id: string) {
    if (isDisabled || e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    drag.current = { id, pointerId: e.pointerId, x: e.clientX, y: e.clientY, ox: 0, oy: 0, px: e.clientX, py: e.clientY, active: false, timer: null };
    if (e.pointerType !== "mouse") drag.current.timer = window.setTimeout(() => start(id), HOLD_MS);
    window.addEventListener("pointermove", winMove);
    window.addEventListener("pointerup", winEnd);
    window.addEventListener("pointercancel", winEnd);
  }

  function onPointerMove(e: PointerEvent) {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y) > SLOP;
    if (!d.active) {
      if (!moved) return;
      if (e.pointerType === "mouse") start(d.id);
      else return end(); // 길게 누르기 전에 움직이면 스크롤이다
    }
    d.px = e.clientX;
    d.py = e.clientY;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      follow();
      // 포인터가 다른 사진의 (레이아웃) 칸 안쪽 가운데 쪽에 들어오면 자리를 바꾼다
      const box = list.current?.getBoundingClientRect();
      const self = tiles.current.get(d.id);
      if (!box || !self || !list.current) return;
      const base = { x: box.left - list.current.offsetLeft, y: box.top - list.current.offsetTop };
      for (const [id, el] of tiles.current) {
        if (id === d.id) continue;
        const left = base.x + el.offsetLeft;
        const top = base.y + el.offsetTop;
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        // 가장자리 20%는 비워 두어 경계에서 왔다 갔다 하지 않게
        if (d.px > left + w * 0.2 && d.px < left + w * 0.8 && d.py > top && d.py < top + h) {
          const from = indexOf(d.id);
          const to = indexOf(id);
          if (from >= 0 && to >= 0) latest.current.onMove(from, to);
          break;
        }
      }
    });
  }

  function end() {
    window.removeEventListener("pointermove", winMove);
    window.removeEventListener("pointerup", winEnd);
    window.removeEventListener("pointercancel", winEnd);
    const d = drag.current;
    if (d?.timer) window.clearTimeout(d.timer);
    cancelAnimationFrame(raf.current);
    // 잡은 사진을 제자리로 부드럽게 내려놓는다
    const el = d && tiles.current.get(d.id);
    if (el && d?.active) {
      paint(el, "", reduced.current ? "none" : EASE);
    }
    if (d?.active) {
      const at = indexOf(d.id);
      if (at >= 0) setAnnounce(`${at + 1}번째로 옮겼어요${at === 0 && coverBadge ? ". 대표 사진이에요" : ""}`);
    }
    drag.current = null;
    setDragId(null);
  }

  useEffect(() => {
    handlers.current = { move: onPointerMove, end };
  });

  function onKeyDown(e: React.KeyboardEvent<HTMLLIElement>, index: number) {
    const to = e.key === "ArrowLeft" || e.key === "ArrowUp" ? index - 1 : e.key === "ArrowRight" || e.key === "ArrowDown" ? index + 1 : -1;
    if (to < 0 || to >= items.length || isDisabled) return;
    e.preventDefault();
    onMove(index, to);
    setAnnounce(`${to + 1}번째로 옮겼어요${to === 0 && coverBadge ? ". 대표 사진이에요" : ""}`);
    // 옮긴 사진에 초점을 계속 둔다
    const id = items[index].id;
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-photo-id="${CSS.escape(id)}"]`)?.focus());
  }

  const pick = (files: FileList | null) => {
    const images = [...(files ?? [])].filter(isPhotoFile);
    if (images.length) onSelect(images.slice(0, Math.max(0, maxCount - items.length)));
  };

  return (
    <div ref={pasteRef} className="ob-FileUpload-root" role="group" aria-label={label}>
      <ul
        ref={list}
        className={`ob-FileUpload-tiles ${fileOver ? styles.fileOver : ""}`}
        onDragOver={(e) => {
          if (isDisabled || full || !e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setFileOver(true);
        }}
        onDragLeave={() => setFileOver(false)}
        onDrop={(e) => {
          if (!e.dataTransfer.files.length) return;
          e.preventDefault();
          setFileOver(false);
          if (!isDisabled && !full) pick(e.dataTransfer.files);
        }}
      >
        <li>
          <button
            type="button"
            className="ob-FileUpload-add"
            disabled={isDisabled || full}
            data-disabled={isDisabled || full ? "" : undefined}
            onClick={() => input.current?.click()}
            aria-label={`${label} 추가 (${items.length}/${maxCount})`}
          >
            <PhotoIcon />
            <span className="ob-FileUpload-count">
              <span className="ob-FileUpload-countNow">{items.length}</span>/{maxCount}
            </span>
          </button>
          <input
            ref={input}
            type="file"
            accept={PHOTO_ACCEPT}
            multiple
            hidden
            onChange={(e) => {
              pick(e.target.files);
              e.target.value = "";
            }}
          />
        </li>
        {items.map((p, i) => (
          <li
            key={p.id}
            ref={(el) => {
              if (el) tiles.current.set(p.id, el);
            }}
            data-photo-id={p.id}
            data-status={p.status}
            className={`ob-FileUpload-tile ${styles.tile} ${dragId === p.id ? styles.dragging : ""}`}
            tabIndex={isDisabled ? -1 : 0}
            aria-label={`사진 ${i + 1}/${items.length}${i === 0 && coverBadge ? ", 대표" : ""}${p.status === "uploading" ? ", 올리는 중" : p.status === "error" ? `, ${p.errorMessage ?? "올리지 못했어요"}` : ""}. 화살표 키로 순서 바꾸기`}
            onPointerDown={(e) => onPointerDown(e, p.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            onContextMenu={(e) => drag.current && e.preventDefault()}
          >
            {p.previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.previewUrl} alt="" className="ob-FileUpload-img" draggable={false} />
            ) : (
              <span className="ob-FileUpload-imgEmpty">
                <PhotoIcon />
              </span>
            )}
            {p.status === "uploading" ? <span className={styles.progress} aria-hidden="true" /> : null}
            {p.status === "error" ? <span className="ob-FileUpload-tileError" aria-hidden="true">!</span> : null}
            {i === 0 && coverBadge ? <span className={styles.cover}>대표</span> : null}
            <button type="button" className="ob-FileUpload-remove" aria-label={`사진 ${i + 1} 빼기`} disabled={isDisabled} onClick={() => onRemove(p.id)}>
              <CloseIcon />
            </button>
          </li>
        ))}
      </ul>
      <span className={styles.srOnly} aria-live="polite">
        {announce}
      </span>
    </div>
  );
}
