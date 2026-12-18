"use client";

// 사진 칸 붙여넣기: 다른 곳에서 이미지를 복사(또는 스크린샷)한 뒤 ⌘V/Ctrl+V 하면 그 사진을 올린다.
// 붙여넣기는 화면 전체에서 받으므로, 사진 칸이 여러 개인 화면에서는 어느 칸으로 갈지 고른다:
//   1) 지금 초점(포커스)이 들어가 있는 칸  2) 마지막으로 누르거나 초점을 준 칸  3) 칸이 하나뿐이면 그 칸
// 글자만 붙여넣을 때는 아무것도 하지 않는다(입력칸에 글자 붙여넣기는 그대로).
import { useEffect, useRef } from "react";

type Entry = { el: HTMLElement | null; onFiles: (files: File[]) => void; touched: number };
const entries = new Set<Entry>();
let listening = false;

function onPaste(e: ClipboardEvent) {
  const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
  if (!files.length) return;
  const list = [...entries];
  const active = document.activeElement;
  const target =
    list.find((x) => x.el && active && x.el.contains(active)) ??
    list.filter((x) => x.touched > 0).sort((a, b) => b.touched - a.touched)[0] ??
    (list.length === 1 ? list[0] : undefined);
  if (!target) return;
  e.preventDefault();
  target.onFiles(files);
}

/**
 * 붙여넣기로 사진 받기. 돌려주는 ref를 사진 칸 바깥 상자에 붙인다.
 * enabled가 false면(비활성·가득 참) 받지 않는다.
 */
export function usePasteFiles<T extends HTMLElement>(onFiles: (files: File[]) => void, enabled = true) {
  const ref = useRef<T | null>(null);
  const handler = useRef(onFiles);
  useEffect(() => {
    handler.current = onFiles;
  });
  useEffect(() => {
    if (!enabled) return;
    const entry: Entry = { el: ref.current, onFiles: (files) => handler.current(files), touched: 0 };
    const touch = () => {
      entry.touched = Date.now();
    };
    const el = ref.current;
    el?.addEventListener("pointerdown", touch);
    el?.addEventListener("focusin", touch);
    entries.add(entry);
    if (!listening) {
      window.addEventListener("paste", onPaste);
      listening = true;
    }
    return () => {
      el?.removeEventListener("pointerdown", touch);
      el?.removeEventListener("focusin", touch);
      entries.delete(entry);
      if (!entries.size && listening) {
        window.removeEventListener("paste", onPaste);
        listening = false;
      }
    };
  }, [enabled]);
  return ref;
}
