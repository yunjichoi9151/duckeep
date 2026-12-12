"use client";

// 아이템 한 개 추가·고치기. 링크를 붙여 넣고 "불러오기"를 누르면 이름·사진·사이트 이름을 채운다.
import { useEffect, useState, useTransition } from "react";
import { Button, Select, TextArea, TextButton, TextField } from "@otbon/react";
import { CURRENCIES, CURRENCY_LABEL, isCoupangPartnersUrl, isCoupangUrl, type Tables } from "@duckeep/shared";
import { convertCoupangLink, loadLinkPreview, saveItem } from "@/app/admin/actions";
import { CoupangSearch, type PickedCoupangProduct } from "./coupang-search";
import { FormStatus } from "@/components/form/form-status";
import { ImageField } from "@/components/admin/image-field";
import { useFormAction } from "@/components/form/use-form-action";
import formStyles from "@/components/form/form.module.css";

export type ItemKind = "product" | "link" | "info" | "place";
type Kind = ItemKind;
export type PlaceOption = { id: number; name: string };

const KIND_TITLE: Record<Kind, string> = { product: "상품", link: "링크", info: "정보", place: "장소" };

const DISCLOSURE_OPTIONS = [
  { value: "none", label: "없음" },
  { value: "affiliate", label: "제휴 링크 (쿠팡 파트너스 등)" },
  { value: "sponsored", label: "협찬 (제품·대가를 받음)" },
];

const ITEM_STATUS_OPTIONS = [
  { value: "active", label: "판매 중" },
  { value: "sold_out", label: "품절" },
  { value: "ended", label: "판매 종료" },
];

export function ItemForm({
  postId,
  item,
  places,
  initialKind = "product",
  initialPlaceId,
  coupangReady = false,
  onDone,
  onSaved,
}: {
  postId: number;
  item?: Tables<"items">;
  places: PlaceOption[];
  initialKind?: ItemKind;
  /** 새 장소 아이템에 미리 골라 둘 장소 */
  initialPlaceId?: number;
  /** 쿠팡 파트너스 API 키가 있는지(있으면 링크 변환·상품 찾기를 쓴다) */
  coupangReady?: boolean;
  /** 닫기(취소) */
  onDone: () => void;
  /** 저장에 성공했을 때. 없으면 닫는다 */
  onSaved?: () => void;
}) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(saveItem);
  const [kind] = useState<Kind>((item?.kind as Kind) ?? initialKind);
  const [url, setUrl] = useState(item?.url ?? "");
  const [title, setTitle] = useState(item?.title ?? "");
  const [seller, setSeller] = useState(item?.seller ?? "");
  const [imagePath, setImagePath] = useState<string | null>(item?.image_path ?? null);
  const [price, setPrice] = useState(item?.price != null ? String(item.price) : "");
  const [searching, setSearching] = useState(false);
  const [loadMessage, setLoadMessage] = useState<string | null>(null);
  const [disclosure, setDisclosure] = useState<string>(item?.disclosure ?? "none");
  // 쿠팡 파트너스 링크를 넣으면 광고 표시를 "제휴"로 자동으로 바꾼다
  const partners = isCoupangPartnersUrl(url.trim());
  const changeUrl = (next: string) => {
    setUrl(next);
    if (isCoupangPartnersUrl(next.trim()) && disclosure === "none") setDisclosure("affiliate");
  };
  const [loading, startLoading] = useTransition();

  useEffect(() => {
    if (state?.ok) (onSaved ?? onDone)();
  }, [state, onDone, onSaved]);

  // 주소를 붙여 넣고 칸을 벗어나면, 이름이 비어 있을 때 자동으로 불러온다
  const [loadedUrl, setLoadedUrl] = useState(item?.url ?? "");
  const autoLoad = () => {
    const u = url.trim();
    if (!title.trim() && u !== loadedUrl && /^https?:\/\/./.test(u)) {
      setLoadedUrl(u);
      load();
    }
  };

  const load = () =>
    startLoading(async () => {
      setLoadMessage(null);
      // 쿠팡은 자동 접속을 막아 두어(봇 차단) 페이지를 열 수 없다. 공식 파트너스 API가 있으면 링크만 바꾼다
      const u = url.trim();
      if (isCoupangUrl(u)) {
        if (!seller) setSeller("쿠팡");
        const fill = " 이름·가격은 직접 쓰거나 'Coupang에서 찾기'로 고르고, 사진은 쿠팡에서 복사해 사진 칸에 붙여넣어(⌘V) 주세요";
        if (isCoupangPartnersUrl(u)) {
          setDisclosure("affiliate");
          setLoadMessage(`파트너스 링크예요. 광고 표시를 "제휴"로 했어요.${coupangReady ? fill.replace("'Coupang에서 찾기'", "'쿠팡에서 찾기'") : fill.replace(" 'Coupang에서 찾기'로 고르고,", "")}`);
          return;
        }
        if (!coupangReady) {
          setLoadMessage(
            "일반 쿠팡 주소라 이대로는 수수료가 생기지 않아요. 쿠팡 파트너스 사이트의 '상품 링크 생성'에서 만든 링크(link.coupang.com/a/…)를 붙여 주세요. 최종 승인 뒤 API 키를 넣으면 자동으로 바꿔 드려요",
          );
          return;
        }
        const converted = await convertCoupangLink(u);
        if (!converted.ok) {
          setLoadMessage(converted.message);
          return;
        }
        setUrl(converted.data);
        setLoadedUrl(converted.data);
        setDisclosure("affiliate");
        setLoadMessage(`내 파트너스 링크로 바꿨어요.${fill.replace("'Coupang에서 찾기'", "'쿠팡에서 찾기'")}`);
        return;
      }
      const result = await loadLinkPreview(url.trim());
      if (!result.ok) {
        setLoadMessage(`${result.message}. 이름과 사진을 직접 넣어 주세요(사진은 복사해 붙여넣기 ⌘V도 돼요)`);
        return;
      }
      if (result.title) setTitle(result.title);
      if (result.siteName && !seller) setSeller(result.siteName);
      if (result.imagePath) setImagePath(result.imagePath);
      setLoadMessage(
        result.title || result.imagePath ? "불러왔어요. 이름이 길면 줄여 주세요" : "페이지에서 이름·사진을 찾지 못했어요. 직접 넣어 주세요",
      );
    });

  return (
    <form className={formStyles.box} onSubmit={onSubmit} onInput={onInput} noValidate aria-label={item ? "아이템 고치기" : "아이템 추가"}>
      <input type="hidden" name="post_id" value={postId} />
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <input type="hidden" name="kind" value={kind} />
      <p className={formStyles.sectionTitle}>
        {KIND_TITLE[kind]} {item ? "고치기" : "추가"}
      </p>

      {kind === "place" ? (
        <Select
          label="장소"
          name="place_id"
          options={places.map((p) => ({ value: String(p.id), label: p.name }))}
          defaultValue={
            item?.place_id != null ? String(item.place_id) : initialPlaceId ? String(initialPlaceId) : undefined
          }
          placeholder={places.length ? "장소 고르기" : "등록한 장소가 없어요"}
          isInvalid={!!err("place_id")}
          errorMessage={err("place_id")}
        />
      ) : null}
      {kind === "place" && !item ? (
        <p className={formStyles.help}>
          목록에 없으면{" "}
          <TextButton href={`/admin/places/new?post=${postId}`} isInline>
            새 장소 등록하기
          </TextButton>
          . 저장하면 이 게시물로 돌아와요.
        </p>
      ) : null}

      {kind !== "info" && kind !== "place" ? (
        <div className={formStyles.field}>
          <div className={formStyles.rowEnd}>
            <TextField
              label={kind === "product" ? "판매 페이지 주소" : "링크 주소"}
              name="url"
              type="url"
              inputMode="url"
              value={url}
              onChange={changeUrl}
              onBlur={autoLoad}
              placeholder="https://"
              isInvalid={!!err("url")}
              errorMessage={err("url")}
              className={formStyles.grow}
            />
            <Button variant="outline" onPress={load} isPending={loading} isDisabled={!/^https?:\/\/./.test(url.trim())}>
              불러오기
            </Button>
          </div>
          {loadMessage ? (
            <p className={formStyles.help} role="status">
              {loadMessage}
            </p>
          ) : null}
          {kind === "product" && coupangReady && !searching ? (
            <div className={formStyles.row}>
              <Button variant="secondary" size="sm" onPress={() => setSearching(true)}>
                쿠팡에서 찾기
              </Button>
            </div>
          ) : null}
          {kind === "product" && coupangReady && searching ? (
            <CoupangSearch
              initialKeyword={title}
              onClose={() => setSearching(false)}
              onPick={(p: PickedCoupangProduct) => {
                setUrl(p.url);
                setLoadedUrl(p.url);
                setTitle(p.name.slice(0, 80));
                setPrice(String(p.price));
                setSeller("쿠팡");
                setDisclosure("affiliate");
                if (p.imagePath) setImagePath(p.imagePath);
                setSearching(false);
                setLoadMessage(
                  p.imagePath ? "골랐어요. 이름이 길면 줄여 주세요" : "골랐어요. 사진을 가져오지 못해서, 쿠팡에서 복사해 붙여넣어(⌘V) 주세요",
                );
              }}
            />
          ) : null}
        </div>
      ) : (
        <input type="hidden" name="url" value="" />
      )}

      <TextField
        label={kind === "product" ? "상품 이름" : kind === "place" ? "보여 줄 이름" : "제목"}
        placeholder={kind === "place" ? "비우면 장소 이름" : undefined}
        name="title"
        value={title}
        onChange={setTitle}
        maxLength={80}
        isInvalid={!!err("title")}
        errorMessage={err("title")}
      />

      {kind !== "link" ? (
        <ImageField label="사진" name="image_path" folder="items" path={imagePath} onPathChange={setImagePath} acceptPaste />
      ) : null}

      {kind === "product" ? (
        <>
          <div className={formStyles.split}>
            <TextField
              label="가격"
              name="price"
              inputMode="numeric"
              value={price}
              onChange={setPrice}
              placeholder="12900"
              isInvalid={!!err("price")}
              errorMessage={err("price")}
            />
            <TextField
              label="가격 확인한 날"
              name="price_checked_on"
              defaultValue={item?.price_checked_on ?? ""}
              placeholder="2026-12-10"
              description="비우면 오늘 날짜"
              isInvalid={!!err("price_checked_on")}
              errorMessage={err("price_checked_on")}
            />
          </div>
          <div className={formStyles.split}>
            <Select
              label="통화"
              name="currency"
              options={CURRENCIES.map((c) => ({ value: c, label: `${CURRENCY_LABEL[c]} (${c})` }))}
              defaultValue={item?.currency ?? "KRW"}
              description="일본 직구템은 엔(JPY)으로 넣으면 ¥1,650처럼 보여요"
            />
            <Select label="판매 상태" name="status" options={ITEM_STATUS_OPTIONS} defaultValue={item?.status ?? "active"} />
          </div>
        </>
      ) : null}

      {kind === "product" || kind === "link" ? (
        <TextField
          label={kind === "product" ? "판매처" : "사이트 이름"}
          name="seller"
          value={seller}
          onChange={setSeller}
          maxLength={40}
          placeholder={kind === "product" ? "쿠팡" : "공식 홈페이지"}
        />
      ) : null}

      {kind === "info" ? <TextArea label="내용" name="body" defaultValue={item?.body ?? ""} minRows={4} maxLength={3000} /> : null}
      {kind === "info" || kind === "product" ? (
        <TextArea
          label="복사용 문구"
          name="copy_texts"
          defaultValue={item?.copy_texts.join("\n") ?? ""}
          minRows={2}
          description={
            kind === "product"
              ? "한 줄에 하나씩. 굿즈 아래에 칩으로 보이고 누르면 복사돼요 (예: 일본어 상품명·검색어)"
              : "한 줄에 하나씩. 방문자가 누르면 복사돼요 (예: 일본어 검색어)"
          }
        />
      ) : null}

      <TextArea label="한 줄 메모" name="note" defaultValue={item?.note ?? ""} maxLength={300} minRows={1} />

      {kind === "product" || kind === "link" ? (
        <Select
          label="광고 표시"
          name="disclosure"
          options={DISCLOSURE_OPTIONS}
          value={disclosure}
          onChange={(v) => setDisclosure(v ?? "none")}
          description={
            partners
              ? "쿠팡 파트너스 링크라서 제휴로 표시해요(대가를 받는 링크는 꼭 표시해야 해요)"
              : "제휴·협찬이면 게시물 맨 위에 안내가 자동으로 붙어요. 쿠팡 링크는 쿠팡 문구로, 다른 사이트는 프로필·시리즈의 제휴 안내 문구로"
          }
        />
      ) : null}

      <FormStatus state={state} />
      <div className={formStyles.row}>
        <Button type="submit" isPending={pending}>
          {item ? "저장" : "추가"}
        </Button>
        <Button variant="ghost" onPress={onDone}>
          {item ? "취소" : "닫기"}
        </Button>
      </div>
    </form>
  );
}
