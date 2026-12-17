"use client";

// 자랑글 올리기. 사진을 고르면 바로 줄여서(위치 정보 제거) 내 폴더에 올리고, 다 올라가면 글을 저장한다.
import { useState } from "react";
import Link from "next/link";
import { Button, FileUpload, TextArea, TextField, toast, type FileUploadItem } from "@otbon/react";
import { WorkTagSelect } from "@/components/form/work-tag-select";
import { createBrag } from "@/app/brag/actions";
import { useMember, browserClient } from "@/components/member/use-member";
import { shrinkPhoto } from "@/lib/brag-image";
import formStyles from "@/components/form/form.module.css";

type Photo = FileUploadItem & { path?: string };

const CATEGORIES = [
  { id: "display", label: "진열" },
  { id: "storage", label: "수납" },
  { id: "deco", label: "꾸미기" },
  { id: "outing", label: "외출" },
];

// kind="pick"이면 추천템 올리기: 사진 · 분류·이름·가격·구매처 · 추천 이유 · 작품
export function BragForm({
  fandomTags,
  kind = "brag",
}: {
  fandomTags: { name: string; kind: string; work: string | null; aliases?: string[] }[];
  kind?: "brag" | "pick";
}) {
  const isPick = kind === "pick";
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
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
    if (isPick && !category) {
      toast.show({ message: "분류를 골라 주세요", icon: "error" });
      return;
    }
    if (isPick && !nameKo.trim()) {
      toast.show({ message: "추천템 이름을 적어 주세요", icon: "error" });
      return;
    }
    if (photos.some((p) => p.status === "uploading")) {
      toast.show({ message: "사진이 다 올라갈 때까지 기다려 주세요", icon: "error" });
      return;
    }
    setPending(true);
    try {
      const res = await createBrag({ photoPaths: ready, body, tags: [...tags], linkUrl, nameKo, nameJa, kind, category, price });
      if (res && !res.ok) toast.show({ message: res.message, icon: "error" });
    } catch (e) {
      if (e instanceof Error && !e.message.includes("NEXT_REDIRECT")) toast.show({ message: "올리지 못했어요", icon: "error" });
      throw e;
    } finally {
      setPending(false);
    }
  }

  const photoField = (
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
  );

  if (isPick) {
    return (
      <div className={formStyles.form}>
        <h2 className={formStyles.groupTitle}>사진</h2>
        {photoField}
        <h2 className={formStyles.groupTitle}>어떤 물건인가요</h2>
        <div className={formStyles.box} role="radiogroup" aria-label="분류">
          <span className={formStyles.fieldLabel}>분류</span>
          <div className={formStyles.choiceRow}>
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={category === c.id}
                className={`${formStyles.choice} ${category === c.id ? formStyles.choiceOn : ""}`}
                onClick={() => setCategory(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <TextField label="이름" value={nameKo} onChange={setNameKo} maxLength={60} placeholder="아크릴 스탠드 3단 진열대" />
        <TextField label="가격 (선택)" value={price} onChange={setPrice} inputMode="numeric" maxLength={10} placeholder="12900" description="원 단위 숫자만" />
        <TextField
          label="구매처 링크 (선택)"
          type="url"
          inputMode="url"
          value={linkUrl}
          onChange={setLinkUrl}
          placeholder="https://… (판매 페이지)"
          description="제휴(수수료) 링크·줄인 주소는 넣을 수 없어요"
        />
        <h2 className={formStyles.groupTitle}>추천 이유</h2>
        <TextArea
          label="이런 점이 좋아요"
          value={body}
          onChange={setBody}
          maxLength={500}
          placeholder="아크릴 스탠드 12개가 딱 들어가요. 먼지 덮개가 있어서 청소가 편해요"
        />
        {fandomTags.length ? <WorkTagSelect label="어울리는 작품 (선택)" tags={fandomTags} selected={tags} onChange={setTags} /> : null}
        <p className={formStyles.help}>
          직접 써 본 물건만 올려 주세요. 광고·홍보 글, 제휴(수수료) 링크는 올릴 수 없어요. <Link href="/terms">이용약관</Link>
        </p>
        <Button size="lg" isFullWidth isPending={pending} onPress={submit}>
          추천템 올리기
        </Button>
      </div>
    );
  }

  return (
    <div className={formStyles.form}>
      <h2 className={formStyles.groupTitle}>사진과 한마디</h2>
      {photoField}
      <TextArea label="자랑 한마디 (선택)" value={body} onChange={setBody} maxLength={500} placeholder="드디어 구한 우사기 마스코트! 장식장 한 칸 다 차지했어요" />
      <h2 className={formStyles.groupTitle}>어떤 굿즈인가요 (선택)</h2>
      <div className={formStyles.box}>
        <TextField
          label="굿즈 이름"
          value={nameKo}
          onChange={setNameKo}
          maxLength={60}
          placeholder="강해진 우사기 마스코트"
          description="적으면 '번개장터에서 찾기' 버튼이 생겨요"
        />
        <TextField
          label="일본어 이름"
          value={nameJa}
          onChange={setNameJa}
          maxLength={80}
          placeholder="強くなった うさぎ マスコット"
          description="메루카리에 올라오는 이름이에요. 적으면 '메루카링에서 찾기' 버튼이 생겨요"
        />
      </div>
      <TextField
        label="구매처 링크"
        type="url"
        inputMode="url"
        value={linkUrl}
        onChange={setLinkUrl}
        placeholder="https://… (보관템·굿즈 판매 페이지)"
        description="제휴(수수료) 링크·줄인 주소는 넣을 수 없어요"
      />
      {fandomTags.length ? <WorkTagSelect label="작품 (선택)" tags={fandomTags} selected={tags} onChange={setTags} /> : null}
      <p className={formStyles.help}>
        양도·거래 글, 남의 사진, 얼굴·개인정보가 보이는 사진, 제휴(수수료) 링크는 올릴 수 없어요. <Link href="/terms">이용약관</Link>
      </p>
      <Button size="lg" isFullWidth isPending={pending} onPress={submit}>
        자랑하기
      </Button>
    </div>
  );
}
