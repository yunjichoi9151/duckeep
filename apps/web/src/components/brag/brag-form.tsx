"use client";

// 자랑글 올리기. 사진을 고르면 바로 줄여서(위치 정보 제거) 내 폴더에 올리고, 다 올라가면 글을 저장한다.
import { useState } from "react";
import Link from "next/link";
import { Button, FileUpload, Tag, TagGroup, TextArea, TextField, toast, type FileUploadItem } from "@otbon/react";
import { createBrag } from "@/app/brag/actions";
import { useMember, browserClient } from "@/components/member/use-member";
import { shrinkPhoto } from "@/lib/brag-image";
import formStyles from "@/components/form/form.module.css";

type Photo = FileUploadItem & { path?: string };

export function BragForm({ fandomTags }: { fandomTags: { name: string; work: string | null }[] }) {
  const { userId } = useMember();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [body, setBody] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [nameKo, setNameKo] = useState("");
  const [nameJa, setNameJa] = useState("");
  const [tags, setTags] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState(false);

  const update = (id: string, patch: Partial<Photo>) => setPhotos((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  async function upload(files: File[]) {
    if (!userId) return;
    const room = 4 - photos.length;
    const picked = files.slice(0, room).map((file) => ({
      file,
      item: { id: crypto.randomUUID(), name: file.name, previewUrl: URL.createObjectURL(file), status: "uploading" as const, progress: 30 },
    }));
    setPhotos((list) => [...list, ...picked.map((p) => p.item)]);
    for (const { file, item } of picked) {
      try {
        const blob = await shrinkPhoto(file);
        const path = `${userId}/${item.id}.jpg`;
        const { error } = await browserClient().storage.from("brags").upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw error;
        update(item.id, { status: "done", path, size: blob.size });
      } catch (e) {
        update(item.id, { status: "error", errorMessage: e instanceof Error && e.message.length < 40 ? e.message : "올리지 못했어요" });
      }
    }
  }

  async function remove(id: string) {
    const photo = photos.find((p) => p.id === id);
    setPhotos((list) => list.filter((p) => p.id !== id));
    if (photo?.path) await browserClient().storage.from("brags").remove([photo.path]);
  }

  async function submit() {
    const ready = photos.filter((p) => p.status === "done" && p.path).map((p) => p.path!);
    if (!ready.length) {
      toast.show({ message: "사진을 한 장 이상 올려 주세요", icon: "error" });
      return;
    }
    if (photos.some((p) => p.status === "uploading")) {
      toast.show({ message: "사진이 다 올라갈 때까지 기다려 주세요", icon: "error" });
      return;
    }
    setPending(true);
    try {
      const res = await createBrag({ photoPaths: ready, body, tags: [...tags], linkUrl, nameKo, nameJa });
      if (res && !res.ok) toast.show({ message: res.message, icon: "error" });
    } catch (e) {
      if (e instanceof Error && !e.message.includes("NEXT_REDIRECT")) toast.show({ message: "올리지 못했어요", icon: "error" });
      throw e;
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={formStyles.form}>
      <FileUpload
        label="사진"
        variant="image"
        items={photos}
        onSelect={upload}
        onRemove={remove}
        accept={["image/*"]}
        maxCount={4}
        isDisabled={!userId || pending}
        description="4장까지. 올릴 때 사진을 줄이고 위치 정보는 지워요. 내가 찍은 사진만 올려 주세요"
      />
      <TextArea label="자랑 한마디 (선택)" value={body} onChange={setBody} maxLength={500} placeholder="드디어 구한 우사기 마스코트! 장식장 한 칸 다 차지했어요" />
      <div className={formStyles.box}>
        <TextField
          label="굿즈 이름 (선택)"
          value={nameKo}
          onChange={setNameKo}
          maxLength={60}
          placeholder="강해진 우사기 마스코트"
          description="적으면 '번개장터에서 찾기' 버튼이 생겨요"
        />
        <TextField
          label="일본어 이름 (선택)"
          value={nameJa}
          onChange={setNameJa}
          maxLength={80}
          placeholder="強くなった うさぎ マスコット"
          description="메루카리에 올라오는 이름이에요. 적으면 '메루카링에서 찾기' 버튼이 생겨요"
        />
      </div>
      <TextField
        label="구매처 링크 (선택)"
        type="url"
        inputMode="url"
        value={linkUrl}
        onChange={setLinkUrl}
        placeholder="https://… (보관템·굿즈 판매 페이지)"
        description="제휴(파트너스) 링크는 넣을 수 없어요"
      />
      {fandomTags.length ? (
        <div className={formStyles.box}>
          <TagGroup label="작품·캐릭터 태그 (선택)" selectionMode="multiple" selectedKeys={tags} onSelectionChange={(keys) => setTags(new Set([...keys].map(String)))}>
            {fandomTags.map((t) => (
              <Tag key={t.name} id={t.name}>
                {t.work ? `${t.name} (${t.work})` : t.name}
              </Tag>
            ))}
          </TagGroup>
        </div>
      ) : null}
      <p className={formStyles.help}>
        양도·거래 글, 남의 사진, 얼굴·개인정보가 보이는 사진, 내 수익이 되는 제휴 링크는 올릴 수 없어요. <Link href="/terms">이용약관</Link>
      </p>
      <Button size="lg" isFullWidth isPending={pending} onPress={submit}>
        자랑하기
      </Button>
    </div>
  );
}
