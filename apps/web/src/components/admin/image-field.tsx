"use client";

// 사진 고르기 → 줄여서 Storage(media)에 올리기 → 경로를 숨은 입력칸에 넣기.
// 큰 사진은 긴 변 1600px의 WebP로 줄여 올린다(움직이는 GIF는 그대로).
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@otbon/react";
import { IMAGE_TYPES, publicMediaUrl, uploadImage } from "@/components/admin/upload";
import styles from "@/components/form/form.module.css";

type Props = {
  label: string;
  name: string;
  folder: "posts" | "items" | "profile";
  defaultPath?: string | null;
  /** 목록용 작은 사진 경로를 함께 보낼 입력칸 이름(대표 사진). 지금 작은 사진 경로가 기본값 */
  thumbName?: string;
  defaultThumbPath?: string | null;
  /** 화면 어디서든 사진을 붙여넣으면(⌘V) 이 칸에 올린다. 사진 칸이 하나뿐인 폼에서만 켠다 */
  acceptPaste?: boolean;
  /** 부모가 경로를 바꿔 넣을 때(링크 불러오기 등) */
  path?: string | null;
  onPathChange?: (path: string | null) => void;
  description?: string;
};

export function ImageField({
  label,
  name,
  folder,
  defaultPath = null,
  thumbName,
  defaultThumbPath = null,
  path: controlled,
  onPathChange,
  description,
  acceptPaste = false,
}: Props) {
  const [thumbPath, setThumbPath] = useState<string | null>(defaultThumbPath);
  const [own, setOwn] = useState<string | null>(defaultPath);
  const path = controlled !== undefined ? controlled : own;
  const setPath = (p: string | null) => {
    setOwn(p);
    onPathChange?.(p);
  };
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  async function upload(file: File) {
    setError(null);
    setPending(true);
    try {
      const uploaded = await uploadImage(file, folder);
      setPath(uploaded.path);
      setThumbPath(uploaded.thumbPath);
    } catch (e) {
      setError(e instanceof Error ? e.message : "사진을 올리지 못했어요");
    } finally {
      setPending(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  // 붙여넣기: 다른 사이트에서 "이미지 복사"한 사진을 ⌘V로 바로 올린다(쿠팡처럼 자동 불러오기가 막힌 곳)
  const uploadRef = useRef(upload);
  useEffect(() => {
    uploadRef.current = upload;
  });
  useEffect(() => {
    if (!acceptPaste) return;
    const onPaste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
      if (!file) return; // 글자 붙여넣기는 그대로 둔다
      e.preventDefault();
      void uploadRef.current(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [acceptPaste]);

  return (
    // 사진 파일을 이 칸 위로 끌어다 놓아도 올라간다(컴퓨터에서 카드뉴스 첫 장을 바로 넣기)
    <div
      className={`${styles.field} ${styles.dropZone} ${dragging ? styles.dragging : ""}`}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        const file = e.dataTransfer.files?.[0];
        if (!file) return;
        e.preventDefault();
        setDragging(false);
        void upload(file);
      }}
    >
      <span className={styles.label} id={`${id}-label`}>
        {label}
      </span>
      <input type="hidden" name={name} value={path ?? ""} />
      {thumbName ? <input type="hidden" name={thumbName} value={path ? (thumbPath ?? "") : ""} /> : null}
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        className={styles.fileInput}
        aria-labelledby={`${id}-label`}
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
        }}
      />
      {path ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={publicMediaUrl(path)} alt="" className={styles.imagePreview} />
      ) : null}
      <div className={styles.row}>
        <Button variant="outline" size="sm" isPending={pending} onPress={() => inputRef.current?.click()}>
          {path ? "사진 바꾸기" : "사진 고르기"}
        </Button>
        {path ? (
          <Button
            variant="ghost"
            size="sm"
            onPress={() => {
              setPath(null);
              setThumbPath(null);
            }}
          >
            사진 빼기
          </Button>
        ) : null}
      </div>
      <p className={styles.help}>
        {description ? `${description} ` : ""}컴퓨터에서는 사진을 이 칸으로 끌어다 놓아도 돼요.
        {acceptPaste ? " 다른 사이트에서 이미지를 복사한 뒤 ⌘V(붙여넣기)해도 올라가요." : ""}
      </p>
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
