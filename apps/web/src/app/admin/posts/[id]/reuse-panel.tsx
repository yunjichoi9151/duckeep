"use client";

// 예전에 다른 게시물에 넣었던 아이템을 찾아 이 게시물에 복사해 넣는다(같은 장식장을 다시 소개할 때 등).
import { useEffect, useState, useTransition } from "react";
import { Badge, Button, TextField, toast } from "@otbon/react";
import { formatPrice } from "@duckeep/shared";
import { copyItemToPost, searchReusableItems, type ReusableItem } from "@/app/admin/actions";
import formStyles from "@/components/form/form.module.css";
import styles from "./items-editor.module.css";

const KIND_LABEL: Record<string, string> = { product: "상품", link: "링크", info: "정보", place: "장소" };

export function ReusePanel({ postId, onDone }: { postId: number; onDone: () => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ReusableItem[] | null>(null);
  const [searching, startSearch] = useTransition();
  const [copying, startCopy] = useTransition();

  // 입력을 멈추고 0.3초 뒤에 찾는다
  useEffect(() => {
    const t = setTimeout(() => {
      startSearch(async () => setResults(await searchReusableItems(postId, query)));
    }, 300);
    return () => clearTimeout(t);
  }, [postId, query]);

  const copy = (item: ReusableItem) =>
    startCopy(async () => {
      const result = await copyItemToPost(item.id, postId);
      toast.show({ message: result.message, icon: result.ok ? "success" : "error" });
    });

  return (
    <div className={formStyles.box}>
      <p className={formStyles.sectionTitle}>예전 아이템 가져오기</p>
      <TextField label="이름·판매처로 찾기" value={query} onChange={setQuery} placeholder="예: 장식장, 쿠팡" />
      {results === null || searching ? (
        <p className={formStyles.help}>찾는 중…</p>
      ) : results.length ? (
        <ul className={styles.list}>
          {results.map((r) => (
            <li key={r.id} className={styles.row}>
              <div className={styles.body}>
                <span className={styles.itemTitle}>{r.title}</span>
                <span className={styles.meta}>
                  <Badge>{KIND_LABEL[r.kind] ?? r.kind}</Badge>
                  {r.price != null ? <span>{formatPrice(r.price, r.currency)}</span> : null}
                  {r.seller ? <span>{r.seller}</span> : null}
                  <span>· {r.postTitle}</span>
                </span>
              </div>
              <Button size="sm" variant="secondary" isPending={copying} onPress={() => copy(r)}>
                가져오기
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={formStyles.help}>{query ? "맞는 아이템이 없어요." : "아직 다른 게시물에 넣은 아이템이 없어요."}</p>
      )}
      <div className={formStyles.row}>
        <Button variant="ghost" onPress={onDone}>
          닫기
        </Button>
      </div>
    </div>
  );
}
