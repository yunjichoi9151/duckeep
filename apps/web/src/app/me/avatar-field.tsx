"use client";

// 프로필 사진: 사진을 고르면 가운데를 정사각형으로 잘라 줄이고(위치 정보 제거) 내 폴더에 올린 뒤 바로 바꾼다.
// 사진이 없으면 활동명 첫 글자가 보인다.
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Button, toast } from "@otbon/react";
import { browserClient } from "@/components/member/use-member";
import { squarePhoto } from "@/lib/brag-image";
import { setAvatar } from "./actions";
import styles from "./avatar-field.module.css";

export function AvatarField({ userId, nickname, src }: { userId: string; nickname: string; src: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(src);
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    try {
      const blob = await squarePhoto(file);
      const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const { error } = await browserClient().storage.from("avatars").upload(path, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      await setAvatar(path);
      setPreview(URL.createObjectURL(blob));
      toast.show({ message: "프로필 사진을 바꿨어요", icon: "success" });
      router.refresh();
    } catch (e) {
      toast.show({ message: e instanceof Error && e.message.length < 40 ? e.message : "사진을 올리지 못했어요", icon: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function clear() {
    setBusy(true);
    try {
      await setAvatar(null);
      setPreview(null);
      router.refresh();
    } catch {
      toast.show({ message: "지우지 못했어요", icon: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.row}>
      <Avatar name={nickname} src={preview ?? undefined} size="xl" isDecorative />
      <div className={styles.actions}>
        <input
          ref={input}
          type="file"
          accept="image/*"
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
            지우기
          </Button>
        ) : null}
      </div>
      <p className={styles.help}>가운데를 정사각형으로 잘라 올려요. 얼굴·개인정보가 보이는 사진, 남의 그림은 피해 주세요.</p>
    </div>
  );
}
