"use client";

// 프로필 사진: 사진을 고르면 가운데를 정사각형으로 잘라 줄이고(위치 정보 제거) 서버로 보내 바로 바꾼다.
// 사진이 없으면 활동명 첫 글자가 보인다.
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Button, toast } from "@otbon/react";
import { usePasteFiles } from "@/lib/use-paste-files";
import { squarePhoto, PHOTO_ACCEPT } from "@/lib/brag-image";
import { setAvatar } from "./actions";
import styles from "./avatar-field.module.css";
import { actionErrorMessage } from "@/lib/stale-action";

export function AvatarField({ nickname, src }: { nickname: string; src: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(src);
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    try {
      const blob = await squarePhoto(file);
      const fd = new FormData();
      fd.append("photo", new File([blob], "avatar.jpg", { type: "image/jpeg" }));
      await setAvatar(fd);
      setPreview(URL.createObjectURL(blob));
      toast.show({ message: "프로필 사진을 바꿨어요", icon: "success" });
      router.refresh();
    } catch (e) {
      toast.show({ message: actionErrorMessage(e, e instanceof Error && e.message.length < 40 ? e.message : "사진을 올리지 못했어요"), icon: "error" });
    } finally {
      setBusy(false);
    }
  }

  // 복사한 이미지 붙여넣기(⌘V/Ctrl+V)로도 바꾼다
  const pasteRef = usePasteFiles<HTMLDivElement>((files) => {
    if (files[0]) void upload(files[0]);
  }, !busy);

  async function clear() {
    setBusy(true);
    try {
      await setAvatar(null);
      setPreview(null);
      toast.show({ message: "프로필 사진을 지웠어요", icon: "success" });
      router.refresh();
    } catch (e) {
      toast.show({ message: actionErrorMessage(e, "지우지 못했어요"), icon: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={pasteRef} className={styles.row}>
      <Avatar name={nickname} src={preview ?? undefined} size="xl" isDecorative />
      <div className={styles.actions}>
        <input
          ref={input}
          type="file"
          accept={PHOTO_ACCEPT}
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void upload(f);
          }}
        />
        <Button variant="secondary" size="sm" isPending={busy} onPress={() => input.current?.click()}>
          {preview ? "사진 바꾸기" : "사진 올리기"}
        </Button>
        {preview ? (
          <Button variant="ghost" size="sm" isDisabled={busy} onPress={clear}>
            삭제하기
          </Button>
        ) : null}
      </div>
    </div>
  );
}
