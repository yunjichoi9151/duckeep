// 자랑 사진을 올리기 전에 브라우저에서 줄인다. 캔버스에 다시 그려 JPEG로 저장하므로
// 사진에 붙어 있던 위치·기기 정보(EXIF)는 따라가지 않는다. 사진 방향은 그리기 전에 바로잡힌다.
const MAX_SIDE = 1600;
const QUALITY = 0.85;
export const MAX_INPUT_BYTES = 20 * 1024 * 1024;

export async function shrinkPhoto(file: File): Promise<Blob> {
  if (file.size > MAX_INPUT_BYTES) throw new Error("사진이 너무 커요(20MB까지)");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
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
