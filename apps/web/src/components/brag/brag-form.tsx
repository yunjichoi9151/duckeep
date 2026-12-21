"use client";

// 굿즈 자랑·추천템 올리기. 사진을 고르면 바로 줄여서(위치 정보 제거) 내 폴더에 올리고, 다 올라가면 글을 저장한다.
//   굿즈 자랑: ① 사진·한마디 ② 작품 ③ 사진 속 굿즈(선택, 최대 5개 이름 + 구매처. 메루카리 검색 단어는 서버가 일본어로 만든다)
//   추천템(kind="pick"): ① 사진 ② 어떤 물건인지(분류·이름·가격·구매처) ③ 추천 이유 ④ 어울리는 작품
//   사진 첫 장에는 "대표" 표시가 붙는다(form.module.css .photos)
import { useState } from "react";
import Link from "next/link";
import { Button, IconButton, TextArea, TextButton, TextField, toast } from "@otbon/react";
import { CloseIcon, PlusIcon } from "@/components/icons";
import { createBrag, updateBrag } from "@/app/goods/actions";
import { useRouter } from "next/navigation";
import { startNavProgress } from "@/components/nav-progress";
import { FormNotice, FormSection } from "@/components/form/form-section";
import { usePhotoUploads } from "@/components/form/use-photo-uploads";
import { PhotoField } from "@/components/form/photo-field";
import { WorkTagSelect } from "@/components/form/work-tag-select";
import formStyles from "@/components/form/form.module.css";

const CATEGORIES = [
  { id: "display", label: "진열" },
  { id: "storage", label: "수납" },
  { id: "deco", label: "꾸미기" },
  { id: "outing", label: "외출" },
];

type FandomTag = { name: string; kind: string; work: string | null; aliases?: string[] };

/** 고칠 때 이미 있는 값 */
export type BragFormValues = {
  id: number;
  photos: { path: string; url: string }[];
  body: string;
  linkUrl: string | null;
  nameKo: string | null;
  /** 굿즈 자랑: 사진 속 굿즈 이름들 */
  items: string[];
  category: string | null;
  price: number | null;
  tags: string[];
};

export function BragForm({
  fandomTags,
  ownerId,
  kind = "brag",
  brag,
}: {
  fandomTags: FandomTag[];
  ownerId: string;
  kind?: "brag" | "pick";
  brag?: BragFormValues;
}) {
  const isPick = kind === "pick";
  const photos = usePhotoUploads({ bucket: "brags", ownerId, folder: (id) => id, max: 4, initial: brag?.photos });
  const [body, setBody] = useState(brag?.body ?? "");
  const [linkUrl, setLinkUrl] = useState(brag?.linkUrl ?? "");
  const [nameKo, setNameKo] = useState(brag?.nameKo ?? "");
  // 사진 속 굿즈 이름(빈 칸 하나는 늘 둔다)
  const [items, setItems] = useState<string[]>(brag?.items.length ? brag.items : [""]);
  const setItem = (i: number, v: string) => setItems((list) => list.map((x, j) => (j === i ? v : x)));
  const [category, setCategory] = useState(brag?.category ?? "");
  const [price, setPrice] = useState(brag?.price != null ? brag.price.toLocaleString("ko-KR") : "");
  const [tags, setTags] = useState<Set<string>>(new Set(brag?.tags ?? []));
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function submit() {
    if (!photos.paths.length) return toast.show({ message: "사진을 한 장 이상 올려 주세요", icon: "error" });
    if (!tags.size) return toast.show({ message: "작품을 골라 주세요", icon: "error" });
    if (isPick && !category) return toast.show({ message: "분류를 골라 주세요", icon: "error" });
    if (isPick && !nameKo.trim()) return toast.show({ message: "추천템 이름을 적어 주세요", icon: "error" });
    if (photos.uploading) return toast.show({ message: "사진이 다 올라갈 때까지 기다려 주세요", icon: "error" });
    setPending(true);
    try {
      const input = { photoPaths: photos.paths, body, tags: [...tags], linkUrl, nameKo, items, kind, category, price };
      const res = brag ? await updateBrag(brag.id, input) : await createBrag(input);
      if (res && !res.ok) toast.show({ message: res.message ?? "저장하지 못했어요", icon: "error" });
      else {
        const to = (res as { to?: string } | undefined)?.to;
        if (to) {
          startNavProgress();
          router.replace(to);
        }
      }
    } catch (e) {
      if (e instanceof Error && /Failed to find Server Action|was not found on the server/i.test(e.message)) {
        toast.show({ message: "사이트가 새 버전으로 바뀌었어요. 새로고침한 뒤 다시 올려 주세요", icon: "error" });
        return;
      }
      if (e instanceof Error && !e.message.includes("NEXT_REDIRECT")) toast.show({ message: brag ? "저장하지 못했어요" : "올리지 못했어요", icon: "error" });
      throw e;
    } finally {
      setPending(false);
    }
  }

  const photoField = (
    <PhotoField
      label="사진"
      items={photos.photos}
      onSelect={(files) => photos.upload(files).catch((e: Error) => toast.show({ message: e.message, icon: "error" }))}
      onRemove={photos.remove}
      onMove={photos.move}
      maxCount={4}
      isDisabled={pending}
    />
  );
  const buyLink = (
    <TextField
      label="구매처 링크"
      type="text"
      inputMode="url"
      value={linkUrl}
      onChange={setLinkUrl}
      placeholder="https://… 판매 페이지"
    />
  );
  const works = <WorkTagSelect label="작품" tags={fandomTags} selected={tags} onChange={setTags} />;

  return (
    <div className={formStyles.sections}>
      {isPick ? (
        <>
          <FormSection step={1} title="사진" required>
            {photoField}
          </FormSection>
          <FormSection step={2} title="어떤 물건인가요" required>
            <div className={formStyles.field} role="radiogroup" aria-label="분류">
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
            <TextField label="이름" value={nameKo} onChange={setNameKo} maxLength={60} placeholder="예: 3단 아크릴 진열대" />
            {/* 원화가 기본: 칸 끝에 "원", 숫자만 받고 세 자리마다 쉼표를 찍어 보여 준다 */}
            <TextField
              label="가격 (선택)"
              value={price}
              onChange={(v) => {
                const digits = v.replace(/\D/g, "").slice(0, 8);
                setPrice(digits ? Number(digits).toLocaleString("ko-KR") : "");
              }}
              inputMode="numeric"
              placeholder="15,000"
              iconEnd={<span className={formStyles.unit}>원</span>}
            />
            {buyLink}
          </FormSection>
          <FormSection step={3} title="추천 이유">
            <TextArea label="추천 이유" isLabelHidden value={body} onChange={setBody} maxLength={500} />
          </FormSection>
          <FormSection step={4} title="어울리는 작품" required>
            {works}
          </FormSection>
        </>
      ) : (
        <>
          <FormSection step={1} title="사진과 한마디" required>
            {photoField}
            <TextArea
              label="자랑 한마디 (선택)"
              value={body}
              onChange={setBody}
              maxLength={500}
            />
          </FormSection>
          <FormSection step={2} title="작품" required>
            {works}
          </FormSection>
          <FormSection step={3} title="사진 속 굿즈">
            <div className={formStyles.itemList}>
              {items.map((v, i) => (
                <div key={i} className={formStyles.itemRow}>
                  <TextField
                    label={`굿즈 ${i + 1}`}
                    isLabelHidden
                    value={v}
                    onChange={(x) => setItem(i, x)}
                    maxLength={60}
                    placeholder={i === 0 ? "예: ○○ 캐릭터 마스코트" : "예: ○○ 캔뱃지"}
                    className={formStyles.grow}
                  />
                  {items.length > 1 ? (
                    <IconButton
                      icon={<CloseIcon />}
                      accessibilityLabel={`굿즈 ${i + 1} 빼기`}
                      variant="ghost"
                      size="sm"
                      onPress={() => setItems((list) => list.filter((_, j) => j !== i))}
                    />
                  ) : null}
                </div>
              ))}
              {items.length < 5 ? (
                <span>
                  <TextButton size="sm" iconStart={<PlusIcon />} onPress={() => setItems((list) => [...list, ""])}>
                    굿즈 더 적기
                  </TextButton>
                </span>
              ) : null}
            </div>
            {buyLink}
          </FormSection>
        </>
      )}
      <FormNotice>
        {isPick
          ? "직접 써 본 물건만 올려 주세요. 광고·홍보 글과 청소년 이용불가(19세) 굿즈는 올릴 수 없어요. "
          : "양도·거래 글, 남이 찍은 사진, 청소년 이용불가(19세) 굿즈는 올릴 수 없어요. "}
        <Link href="/terms">이용약관</Link>
      </FormNotice>
      <Button size="lg" isFullWidth isPending={pending} onPress={submit}>
        {brag ? "저장" : isPick ? "추천템 올리기" : "자랑하기"}
      </Button>
    </div>
  );
}
