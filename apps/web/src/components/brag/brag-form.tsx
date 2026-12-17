"use client";

// 굿즈 자랑·추천템 올리기. 사진을 고르면 바로 줄여서(위치 정보 제거) 내 폴더에 올리고, 다 올라가면 글을 저장한다.
//   굿즈 자랑: ① 사진 ② 한마디 ③ 작품 ④ 어떤 굿즈인지(선택: 이름·일본어 이름·구매처)
//   추천템(kind="pick"): ① 사진 ② 어떤 물건인지(분류·이름·가격·구매처) ③ 추천 이유 ④ 어울리는 작품(선택)
import { useState } from "react";
import Link from "next/link";
import { Button, FileUpload, TextArea, TextField, toast } from "@otbon/react";
import { createBrag } from "@/app/brag/actions";
import { FormNotice, FormSection } from "@/components/form/form-section";
import { usePhotoUploads } from "@/components/form/use-photo-uploads";
import { WorkTagSelect } from "@/components/form/work-tag-select";
import formStyles from "@/components/form/form.module.css";

const CATEGORIES = [
  { id: "display", label: "진열" },
  { id: "storage", label: "수납" },
  { id: "deco", label: "꾸미기" },
  { id: "outing", label: "외출" },
];

type FandomTag = { name: string; kind: string; work: string | null; aliases?: string[] };

export function BragForm({ fandomTags, ownerId, kind = "brag" }: { fandomTags: FandomTag[]; ownerId: string; kind?: "brag" | "pick" }) {
  const isPick = kind === "pick";
  const photos = usePhotoUploads({ bucket: "brags", ownerId, folder: (id) => id, max: 4 });
  const [body, setBody] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [nameKo, setNameKo] = useState("");
  const [nameJa, setNameJa] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [tags, setTags] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState(false);

  async function submit() {
    if (!photos.paths.length) return toast.show({ message: "사진을 한 장 이상 올려 주세요", icon: "error" });
    if (isPick && !category) return toast.show({ message: "분류를 골라 주세요", icon: "error" });
    if (isPick && !nameKo.trim()) return toast.show({ message: "추천템 이름을 적어 주세요", icon: "error" });
    if (photos.uploading) return toast.show({ message: "사진이 다 올라갈 때까지 기다려 주세요", icon: "error" });
    setPending(true);
    try {
      const res = await createBrag({ photoPaths: photos.paths, body, tags: [...tags], linkUrl, nameKo, nameJa, kind, category, price });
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
      items={photos.photos}
      onSelect={(files) => photos.upload(files).catch((e: Error) => toast.show({ message: e.message, icon: "error" }))}
      onRemove={photos.remove}
      accept={["image/*"]}
      maxCount={4}
      isDisabled={pending}
      description="4장까지, 첫 장이 대표 사진이에요"
    />
  );
  const buyLink = (
    <TextField
      label="구매처 링크"
      type="url"
      inputMode="url"
      value={linkUrl}
      onChange={setLinkUrl}
      placeholder="https://smartstore.naver.com/…"
      description="제휴(수수료) 링크·줄인 주소는 넣을 수 없어요"
    />
  );
  const works = fandomTags.length ? <WorkTagSelect label="작품" tags={fandomTags} selected={tags} onChange={setTags} /> : null;

  return (
    <div className={formStyles.sections}>
      {isPick ? (
        <>
          <FormSection step={1} title="사진">
            {photoField}
          </FormSection>
          <FormSection step={2} title="어떤 물건인가요">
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
            <TextField label="이름" value={nameKo} onChange={setNameKo} maxLength={60} placeholder="다이소 3단 아크릴 진열대" />
            <TextField label="가격 (선택)" value={price} onChange={setPrice} inputMode="numeric" maxLength={10} placeholder="5000" description="원 단위 숫자만" />
            {buyLink}
          </FormSection>
          <FormSection step={3} title="추천 이유">
            <TextArea
              label="이런 점이 좋아요"
              value={body}
              onChange={setBody}
              maxLength={500}
              placeholder="아크릴 스탠드 12개가 딱 들어가요. 뒤 칸이 높아서 앞 칸에 가려지지 않아요"
            />
          </FormSection>
          {works ? (
            <FormSection step={4} title="어울리는 작품" optional>
              {works}
            </FormSection>
          ) : null}
        </>
      ) : (
        <>
          <FormSection step={1} title="사진과 한마디">
            {photoField}
            <TextArea
              label="자랑 한마디 (선택)"
              value={body}
              onChange={setBody}
              maxLength={500}
              placeholder="드디어 구한 하이큐 랜덤 캔뱃지 히나타! 장식장 맨 앞줄에 뒀어요"
            />
          </FormSection>
          {works ? (
            <FormSection step={2} title="작품" optional>
              {works}
            </FormSection>
          ) : null}
          <FormSection step={works ? 3 : 2} title="어떤 굿즈인가요" optional>
            <TextField
              label="굿즈 이름"
              value={nameKo}
              onChange={setNameKo}
              maxLength={60}
              placeholder="하이큐 캔뱃지 컬렉션 히나타 쇼요"
              description="적으면 ‘번개장터에서 찾기’ 버튼이 생겨요"
            />
            <TextField
              label="일본어 이름"
              value={nameJa}
              onChange={setNameJa}
              maxLength={80}
              placeholder="ハイキュー!! 缶バッジコレクション 日向翔陽"
              description="적으면 ‘메루카링에서 찾기’ 버튼이 생겨요"
            />
            {buyLink}
          </FormSection>
        </>
      )}
      <FormNotice>
        {isPick ? "직접 써 본 물건만 올려 주세요. 광고·홍보 글, 제휴(수수료) 링크는 올릴 수 없어요. " : "양도·거래 글, 남의 사진, 얼굴·개인정보가 보이는 사진, 제휴(수수료) 링크는 올릴 수 없어요. "}
        <Link href="/terms">이용약관</Link>
      </FormNotice>
      <Button size="lg" isFullWidth isPending={pending} onPress={submit}>
        {isPick ? "추천템 올리기" : "자랑하기"}
      </Button>
    </div>
  );
}
