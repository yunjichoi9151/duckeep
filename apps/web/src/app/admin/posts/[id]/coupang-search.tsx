"use client";

// 쿠팡 파트너스 API로 상품 찾기. 고르면 이름·가격·사진·내 파트너스 링크를 아이템 칸에 채운다.
// 쿠팡은 시간당 호출 수를 제한하므로 입력할 때마다가 아니라 "찾기"를 눌렀을 때만 부른다.
import { useState, useTransition } from "react";
import { Button, List, ListItem, TextField } from "@otbon/react";
import { formatPrice } from "@duckeep/shared";
import { importCoupangImage, searchCoupang } from "@/app/admin/actions";
import type { CoupangProduct } from "@/lib/coupang";
import formStyles from "@/components/form/form.module.css";
import styles from "./coupang-search.module.css";

export type PickedCoupangProduct = { name: string; price: number; url: string; imagePath: string | null };

export function CoupangSearch({
  initialKeyword,
  onPick,
  onClose,
}: {
  initialKeyword: string;
  onPick: (p: PickedCoupangProduct) => void;
  onClose: () => void;
}) {
  const [keyword, setKeyword] = useState(initialKeyword);
  const [results, setResults] = useState<CoupangProduct[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [picking, startPick] = useTransition();

  const search = () =>
    start(async () => {
      setMessage(null);
      const r = await searchCoupang(keyword);
      if (!r.ok) {
        setMessage(r.message);
        return;
      }
      setResults(r.data);
      if (!r.data.length) setMessage("찾는 상품이 없어요. 다른 이름으로 찾아보세요");
    });

  const pick = (p: CoupangProduct) =>
    startPick(async () => {
      const { imagePath } = await importCoupangImage(p.imageUrl);
      onPick({ name: p.name, price: p.price, url: p.url, imagePath });
    });

  return (
    <div className={styles.panel}>
      {/* 바깥이 아이템 폼이라 폼을 겹칠 수 없어서, Enter는 여기서 받아 찾기로 돌린다(폼 저장이 되지 않게) */}
      <div
        className={formStyles.rowEnd}
        // 캡처 단계에서 받는다(옷본 TextField가 키 이벤트를 위로 올려 보내지 않는다)
        onKeyDownCapture={(e) => {
          if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
            e.preventDefault();
            if (keyword.trim().length >= 2) search();
          }
        }}
      >
        <TextField label="쿠팡에서 찾기" value={keyword} onChange={setKeyword} placeholder="예: 치이카와 인형" className={formStyles.grow} />
        <Button variant="outline" onPress={search} isPending={pending} isDisabled={keyword.trim().length < 2}>
          찾기
        </Button>
      </div>
      <p className={formStyles.help}>쿠팡이 한 시간에 부를 수 있는 횟수를 정해 두어서, 찾기를 누를 때만 검색해요.</p>
      {message ? (
        <p className={formStyles.help} role="status">
          {message}
        </p>
      ) : null}
      {results?.length ? (
        <List aria-label="쿠팡 검색 결과">
          {results.map((p) => (
            <ListItem
              key={p.id}
              title={p.name}
              description={`${formatPrice(p.price)}${p.isRocket ? " · 로켓배송" : ""}`}
              descriptionLines={1}
              // eslint-disable-next-line @next/next/no-img-element
              start={<img src={p.imageUrl} alt="" className={styles.image} loading="lazy" />}
              onPress={() => pick(p)}
              isDisabled={picking}
            />
          ))}
        </List>
      ) : null}
      <div className={formStyles.row}>
        <Button variant="ghost" size="sm" onPress={onClose}>
          닫기
        </Button>
      </div>
    </div>
  );
}
