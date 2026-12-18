"use client";

// 사진 칸(순서 바꾸기 되는 판). 옷본 FileUpload(image)와 같은 모양(같은 class)을 쓰고, 사진 순서를 끌어서 바꿀 수 있게 했다.
// 옷본 FileUpload에는 순서 바꾸기가 없어 덕킵에서 따로 만든다(docs/otbon-feedback.md).
//   - 마우스: 사진을 잡고 끌면 바로 자리가 바뀐다
//   - 터치: 사진을 잠깐 길게 누른 뒤 끈다(그냥 밀면 화면이 스크롤된다)
//   - 키보드: 사진에 초점을 두고 ←/→ 로 옮긴다
//   - 첫 사진이 대표. 파일을 칸 위로 끌어 놓아도 올라간다
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { FileUploadItem } from "@otbon/react";
import { CloseIcon, PhotoIcon } from "@/components/icons";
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
const SLOP = 8;

export function PhotoField({ label, items, onSelect, onRemove, onMove, maxCount, isDisabled = false, coverBadge = true }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const drag = useRef<{ id: string; pointerId: number; x: number; y: number; active: boolean; timer: number | null } | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [fileOver, setFileOver] = useState(false);
  const full = items.length >= maxCount;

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

  function start(id: string) {
    if (!drag.current) return;
    drag.current.active = true;
    setDragId(id);
    navigator.vibrate?.(10);
  }

  function onPointerDown(e: ReactPointerEvent<HTMLLIElement>, id: string) {
    if (isDisabled || e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    drag.current = { id, pointerId: e.pointerId, x: e.clientX, y: e.clientY, active: false, timer: null };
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
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-photo-id]");
    const overId = over?.dataset.photoId;
    if (!overId || overId === d.id) return;
    const from = indexOf(d.id);
    const to = indexOf(overId);
    if (from >= 0 && to >= 0) latest.current.onMove(from, to);
  }

  function end() {
    window.removeEventListener("pointermove", winMove);
    window.removeEventListener("pointerup", winEnd);
    window.removeEventListener("pointercancel", winEnd);
    const d = drag.current;
    if (d?.timer) window.clearTimeout(d.timer);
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
    const images = [...(files ?? [])].filter((f) => f.type.startsWith("image/"));
    if (images.length) onSelect(images.slice(0, Math.max(0, maxCount - items.length)));
  };

  return (
    <div className="ob-FileUpload-root" role="group" aria-label={label}>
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
            accept="image/*"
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
