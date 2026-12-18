"use client";

// 사진 올리기 공통: 긴 변 1600px WebP로 줄여 media에 올리고, 목록용 작은 사진(긴 변 480px)도 thumbs/에 함께 올린다.
import { thumbPathOf } from "@duckeep/shared";
import { createOperatorClient } from "@/lib/supabase/client";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 1600;
const THUMB_SIDE = 480;

async function resize(file: File, maxSide: number, keepSmall: boolean): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  if (keepSmall && scale === 1 && file.size <= 1.5 * 1024 * 1024 && file.type !== "image/png") {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("변환 실패"))), "image/webp", maxSide === THUMB_SIDE ? 0.8 : 0.86),
  );
}

export function publicMediaUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${path}`;
}

/** 사진 한 장 올리기. 실패하면 사람이 읽을 메시지로 던진다 */
export async function uploadImage(file: File, folder: "posts" | "items" | "profile"): Promise<{ path: string; thumbPath: string | null }> {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error("JPG·PNG·WebP·GIF 사진만 올릴 수 있어요");
  // 움직이는 GIF는 그대로 올린다
  const blob = file.type === "image/gif" ? file : await resize(file, MAX_SIDE, true);
  if (blob.size > MAX_BYTES) throw new Error("5MB보다 작은 사진을 골라 주세요");
  const ext = blob.type === "image/webp" ? "webp" : (file.type.split("/")[1] ?? "jpg").replace("jpeg", "jpg");
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const storage = createOperatorClient().storage.from("media");
  const { error } = await storage.upload(path, blob, { contentType: blob.type || file.type });
  if (error) throw new Error("사진을 올리지 못했어요. 다시 시도해 주세요");

  // 작은 사진은 실패해도 괜찮다(목록이 큰 사진을 쓴다)
  let thumbPath: string | null = null;
  try {
    const thumb = await resize(file, THUMB_SIDE, false);
    const target = thumbPathOf(path);
    const { error: thumbError } = await storage.upload(target, thumb, { contentType: "image/webp" });
    if (!thumbError) thumbPath = target;
  } catch {
    thumbPath = null;
  }
  return { path, thumbPath };
}
