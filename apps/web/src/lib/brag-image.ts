// 자랑 사진을 올리기 전에 브라우저에서 줄인다. 캔버스에 다시 그려 JPEG로 저장하므로
// 사진에 붙어 있던 위치·기기 정보(EXIF)는 따라가지 않는다. 사진 방향은 그리기 전에 바로잡힌다.
const MAX_SIDE = 1600;
const QUALITY = 0.85;
export const MAX_INPUT_BYTES = 20 * 1024 * 1024;
/** 사진 고르는 칸의 accept(아이폰 HEIC도) */
export const PHOTO_ACCEPT = "image/*,.heic,.heif";

/** 아이폰 사진(HEIC·HEIF)인지. PC 브라우저는 형식(type)을 비워 두기도 해서 확장자도 본다 */
export function isHeicFile(file: File): boolean {
  return /image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
}

/** 고른 파일이 사진인지(HEIC 포함) */
export function isPhotoFile(file: File): boolean {
  return file.type.startsWith("image/") || isHeicFile(file);
}

/**
 * 파일을 그릴 수 있는 그림(ImageBitmap)으로. 방향은 사진 정보대로 바로잡는다.
 * HEIC는 사파리만 바로 읽으므로, 못 읽으면 변환기(heic-to, 약 3MB)를 그때만 불러와 푼다.
 */
async function toBitmap(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch (e) {
    if (!isHeicFile(file)) throw e;
    try {
      const { heicTo } = await import("heic-to/csp");
      return await heicTo({ blob: file, type: "bitmap", options: { imageOrientation: "from-image" } });
    } catch {
      throw new Error("이 사진은 읽지 못했어요");
    }
  }
}

export async function shrinkPhoto(file: File): Promise<Blob> {
  if (file.size > MAX_INPUT_BYTES) throw new Error("사진이 너무 커요(20MB까지)");
  const bitmap = await toBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("사진을 줄이지 못했어요");
  ctx.fillStyle = "#fff"; // 투명한 PNG는 흰 바탕으로
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
  if (!blob) throw new Error("사진을 줄이지 못했어요");
  return blob;
}

/** 프로필 사진: 가운데를 정사각형으로 잘라 400px JPEG로(위치 정보는 따라가지 않는다) */
export async function squarePhoto(file: File, side = 400): Promise<Blob> {
  if (file.size > MAX_INPUT_BYTES) throw new Error("사진이 너무 커요(20MB까지)");
  const bitmap = await toBitmap(file);
  const crop = Math.min(bitmap.width, bitmap.height);
  const size = Math.min(side, crop);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("사진을 줄이지 못했어요");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(bitmap, (bitmap.width - crop) / 2, (bitmap.height - crop) / 2, crop, crop, 0, 0, size, size);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
  if (!blob) throw new Error("사진을 줄이지 못했어요");
  return blob;
}
