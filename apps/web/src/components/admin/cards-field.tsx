"use client";

// 게시물 이미지 여러 장 올리기. 여러 장을 한 번에 고르거나 끌어다 놓고, 사진을 끌어서 순서를 바꾸고 X로 뺀다.
// 게시물 화면에서 옆으로 넘겨 본다. 첫 장이 대표 사진(목록·공유 미리보기)이 된다. 복사한 사진은 ⌘V로 붙여넣는다.
// 키보드로는 사진에 초점을 두고 ←·→로 옮기고 Delete로 뺀다.
import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Badge, Button } from "@otbon/react";
import { IMAGE_TYPES, publicMediaUrl, uploadImage } from "@/components/admin/upload";
import { CloseIcon } from "@/components/icons";
import formStyles from "@/components/form/form.module.css";
import styles from "./cards-field.module.css";

const MAX = 20;

export function CardsField({ name, defaultPaths = [] }: { name: string; defaultPaths?: string[] }) {
  const [paths, setPaths] = useState<string[]>(defaultPaths);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  async function add(files: File[]) {
    setError(null);
    const room = MAX - paths.length;
    const picked = files.filter((f) => IMAGE_TYPES.includes(f.type)).slice(0, room);
    if (!picked.length) {
      setError(room <= 0 ? `이미지는 ${MAX}장까지 넣을 수 있어요` : "JPG·PNG·WebP·GIF 사진만 올릴 수 있어요");
      return;
    }
    // 고른 순서(파일 이름 순)대로. 01, 02… 이름이면 그대로 맞는다
    picked.sort((a, b) => a.name.localeCompare(b.name, "ko", { numeric: true }));
    const added: string[] = [];
    try {
      for (const [i, file] of picked.entries()) {
        setProgress(`${i + 1} / ${picked.length}장 올리는 중`);
        added.push((await uploadImage(file, "posts")).path);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "사진을 올리지 못했어요");
    } finally {
      setPaths((prev) => [...prev, ...added]);
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  // 붙여넣기: 다른 사이트에서 "이미지 복사"한 사진을 ⌘V로 바로 넣는다. 맨 뒤에 붙는다.
  // 아이템 창처럼 열린 대화상자 안에서 붙여넣으면 그쪽 사진 칸 몫이라 건드리지 않는다.
  const addRef = useRef(add);
  useEffect(() => {
    addRef.current = add;
  });
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
      if (!files.length) return; // 글자 붙여넣기는 그대로 둔다
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('[role="dialog"]') || document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      void addRef.current(files);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  // 끌어서 순서 바꾸기. 마우스와 터치 모두 pointer 이벤트로 처리한다.
  // 끄는 동안 손가락이 지나가는 칸으로 바로 옮겨서, 놓기 전에 결과를 볼 수 있다.
  const [dragPath, setDragPath] = useState<string | null>(null);

  function startDrag(e: ReactPointerEvent<HTMLElement>, path: string) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragPath(path);
  }

  function dragMove(e: ReactPointerEvent<HTMLElement>) {
    if (!dragPath) return;
    const target = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>("[data-card-path]")
      ?.dataset.cardPath;
    if (!target || target === dragPath) return;
    setPaths((prev) => {
      const from = prev.indexOf(dragPath);
      const to = prev.indexOf(target);
      if (from < 0 || to < 0) return prev;
      const next = [...prev];
      next.splice(from, 1);
      next.splice(to, 0, dragPath);
      return next;
    });
  }

  const endDrag = () => setDragPath(null);

  const remove = (path: string) => setPaths((prev) => prev.filter((x) => x !== path));

  const move = (i: number, dir: -1 | 1) =>
    setPaths((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div
      className={`${formStyles.field} ${formStyles.dropZone} ${dragging ? formStyles.dragging : ""}`}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        const files = Array.from(e.dataTransfer.files ?? []);
        if (!files.length) return;
        e.preventDefault();
        setDragging(false);
        void add(files);
      }}
    >
      <span className={formStyles.label} id={`${id}-label`}>
        이미지 {paths.length ? `${paths.length}장` : ""}
      </span>
      <input type="hidden" name={name} value={JSON.stringify(paths)} />
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={IMAGE_TYPES.join(",")}
        className={formStyles.fileInput}
        aria-labelledby={`${id}-label`}
        tabIndex={-1}
        onChange={(e) => void add(Array.from(e.target.files ?? []))}
      />

      {paths.length ? (
        <ol className={`${styles.list} ${dragPath ? styles.sorting : ""}`}>
          {paths.map((p, i) => (
            <li key={p} className={`${styles.card} ${dragPath === p ? styles.dragged : ""}`} data-card-path={p}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={publicMediaUrl(p)}
                alt=""
                role="button"
                draggable={false}
                className={styles.image}
                onPointerDown={(e) => startDrag(e, p)}
                onPointerMove={dragMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                tabIndex={0}
                aria-label={`${i + 1}번째 이미지. 화살표로 순서 바꾸기`}
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft" || e.key === "ArrowUp") move(i, -1);
                  else if (e.key === "ArrowRight" || e.key === "ArrowDown") move(i, 1);
                  else if (e.key === "Delete" || e.key === "Backspace") remove(p);
                  else return;
                  e.preventDefault();
                }}
              />
              <span className={styles.number}>
                <Badge>{i + 1}</Badge>
              </span>
              <button
                type="button"
                className={styles.remove}
                aria-label={`${i + 1}번째 이미지 빼기`}
                onClick={() => remove(p)}
              >
                <CloseIcon />
              </button>
            </li>
          ))}
        </ol>
      ) : null}

      <div className={formStyles.row}>
        <Button variant="outline" size="sm" isPending={!!progress} onPress={() => inputRef.current?.click()}>
          {paths.length ? "이미지 더 넣기" : "이미지 고르기"}
        </Button>
        {progress ? <span className={formStyles.help}>{progress}</span> : null}
      </div>
      <p className={formStyles.help}>
        첫 번째 이미지가 대표 사진이 돼요(목록·공유 미리보기). 여러 장을 한 번에 고르거나, 끌어다 놓거나, 복사해서 ⌘V로 붙여넣어도 돼요. 사진을 끌어서 순서를 바꾸고 X로 빼요.
      </p>
      {error ? (
        <p className={formStyles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
