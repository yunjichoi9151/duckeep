"use client";

// 회원 사진 올리기(굿즈 자랑·추천템·일정 공용). 고르면 바로 줄이고(위치 정보 제거) 내 폴더에 올린다.
// 올리기 전에 이 브라우저의 로그인 계정이 화면의 계정(서버 기준 ownerId)과 같은지 본다:
// 다른 탭에서 계정을 바꾸면 어긋나서 저장소 권한에 막히니, 그때는 새로 고침을 안내한다.
import { useState } from "react";
import type { FileUploadItem } from "@otbon/react";
import { browserClient } from "@/components/member/use-member";
import { isHeicFile, shrinkPhoto } from "@/lib/brag-image";

export type Photo = FileUploadItem & { path?: string };

export function usePhotoUploads({
  bucket,
  ownerId,
  folder,
  max,
  initial = [],
}: {
  bucket: string;
  ownerId: string;
  /** 회원 id → 올릴 폴더(예: id => `members/${id}`) */
  folder: (id: string) => string;
  max: number;
  /** 고칠 때 이미 있는 사진 */
  initial?: { path: string; url: string }[];
}) {
  const [photos, setPhotos] = useState<Photo[]>(() =>
    initial.map((p) => ({ id: p.path, name: p.path.split("/").pop() ?? "사진", previewUrl: p.url, status: "done" as const, path: p.path })),
  );
  const update = (id: string, patch: Partial<Photo>) => setPhotos((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  /** 고른 사진을 올리고, 이번에 올라간 경로를 돌려준다 */
  async function upload(files: File[]): Promise<string[]> {
    const { data } = await browserClient().auth.getSession();
    if (data.session?.user.id !== ownerId) {
      throw new Error("다른 탭에서 계정이 바뀌었어요. 새로 고침한 뒤 다시 올려 주세요");
    }
    const room = max - photos.length;
    const picked = files.slice(0, Math.max(0, room)).map((file) => ({
      file,
      // HEIC는 PC 브라우저가 미리보기를 못 그려 깨진 그림이 뜨므로, 바꿀 때까지 빈 칸(사진 아이콘)으로 둔다
      item: {
        id: crypto.randomUUID(),
        name: file.name,
        previewUrl: isHeicFile(file) ? undefined : URL.createObjectURL(file),
        status: "uploading" as const,
        progress: 30,
      } as Photo,
    }));
    setPhotos((list) => [...list, ...picked.map((p) => p.item)]);
    const done: string[] = [];
    for (const { file, item } of picked) {
      try {
        const blob = await shrinkPhoto(file);
        // 줄인 JPEG가 나오면 올리기 전에 미리보기부터 바꾼다
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
        const preview = URL.createObjectURL(blob);
        update(item.id, { previewUrl: preview });
        const path = `${folder(ownerId)}/${item.id}.jpg`;
        const { error } = await browserClient().storage.from(bucket).upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw error;
        update(item.id, { status: "done", path, size: blob.size });
        done.push(path);
      } catch (e) {
        update(item.id, { status: "error", errorMessage: e instanceof Error && e.message.length < 40 ? e.message : "올리지 못했어요" });
      }
    }
    return done;
  }

  /** 목록에서 뺀다. 이번에 새로 올린 사진이면 저장소에서도 지운다(원래 있던 사진은 저장할 때 정리) */
  async function remove(id: string) {
    const photo = photos.find((p) => p.id === id);
    setPhotos((list) => list.filter((p) => p.id !== id));
    const isNew = photo?.path && !initial.some((i) => i.path === photo.path);
    if (isNew) await browserClient().storage.from(bucket).remove([photo!.path!]);
  }

  /** 순서 바꾸기(끌기·화살표 키). 첫 사진이 대표 */
  function move(from: number, to: number) {
    setPhotos((list) => {
      const next = [...list];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  const paths = photos.filter((p) => p.status === "done" && p.path).map((p) => p.path!);
  const uploading = photos.some((p) => p.status === "uploading");
  return { photos, upload, remove, move, paths, uploading };
}
