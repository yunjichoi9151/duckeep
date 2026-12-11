"use client";

// 게시물 안의 아이템 목록. 순서 바꾸기(위·아래), 고치기, 지우기, 새로 추가.
import { useCallback, useState, useTransition } from "react";
import { Badge, Button, Dialog, IconButton, toast } from "@otbon/react";
import { formatPrice, type Tables } from "@duckeep/shared";
import { deleteItem, moveItem } from "@/app/admin/actions";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon } from "@/components/icons";
import { ItemForm, type ItemKind, type PlaceOption } from "./item-form";
import { ReusePanel } from "./reuse-panel";
import styles from "./items-editor.module.css";

const ADD_BUTTONS: { kind: ItemKind; label: string }[] = [
  { kind: "product", label: "상품" },
  { kind: "place", label: "장소" },
  { kind: "link", label: "링크" },
  { kind: "info", label: "정보" },
];

const KIND_LABEL: Record<Tables<"items">["kind"], string> = { product: "상품", link: "링크", info: "정보", place: "장소" };

function mediaUrl(path: string | null) {
  return path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${path}` : null;
}

export function ItemsEditor({
  postId,
  items,
  places,
  newPlaceId,
  coupangReady,
}: {
  postId: number;
  items: Tables<"items">[];
  places: PlaceOption[];
  /** 방금 등록하고 돌아온 장소 */
  newPlaceId?: number;
  coupangReady: boolean;
}) {
  const [editing, setEditing] = useState<number | "new" | "reuse" | null>(newPlaceId ? "new" : null);
  const [newKind, setNewKind] = useState<ItemKind>(newPlaceId ? "place" : "product");
  // 새 아이템을 저장하면 폼을 비우고 열어 둔다(여러 개를 이어서 넣기 쉽게)
  const [formRound, setFormRound] = useState(0);
  const nextForm = useCallback(() => setFormRound((n) => n + 1), []);
  const [deleting, setDeleting] = useState<Tables<"items"> | null>(null);
  const [busy, startBusy] = useTransition();
  const close = useCallback(() => setEditing(null), []);

  const move = (id: number, dir: "up" | "down") => startBusy(() => moveItem(id, dir));

  return (
    <section className={styles.section} aria-labelledby="items-title">
      <div className={styles.head}>
        <h2 id="items-title" className={styles.title}>
          아이템 <span className={styles.count}>{items.length}개</span>
        </h2>
      </div>

      {/* 종류별 추가 버튼. 무엇을 넣을 수 있는지 한눈에 보이게 */}
      {editing === "reuse" ? (
        <ReusePanel postId={postId} onDone={close} />
      ) : editing !== "new" ? (
        <div className={styles.addRow} role="group" aria-label="아이템 추가">
          {ADD_BUTTONS.map((b) => (
            <Button
              key={b.kind}
              size="sm"
              variant="secondary"
              iconStart={<PlusIcon />}
              onPress={() => {
                setNewKind(b.kind);
                setEditing("new");
              }}
            >
              {b.label}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onPress={() => setEditing("reuse")}>
            예전 아이템 가져오기
          </Button>
        </div>
      ) : (
        <ItemForm
          key={`${newKind}-${formRound}`}
          postId={postId}
          places={places}
          initialKind={newKind}
          initialPlaceId={newKind === "place" && formRound === 0 ? newPlaceId : undefined}
          coupangReady={coupangReady}
          onDone={close}
          onSaved={nextForm}
        />
      )}

      {items.length ? (
        <ol className={styles.list}>
          {items.map((item, index) => {
            const image = mediaUrl(item.image_path);
            const price = formatPrice(item.price, item.currency);
            return (
              <li key={item.id} className={styles.item}>
                {editing === item.id ? (
                  <ItemForm postId={postId} item={item} places={places} coupangReady={coupangReady} onDone={close} />
                ) : (
                  <div className={styles.row}>
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={image} alt="" className={styles.thumb} />
                    ) : (
                      <span className={styles.thumb} aria-hidden="true" />
                    )}
                    <div className={styles.body}>
                      <span className={styles.itemTitle}>{item.title}</span>
                      <span className={styles.meta}>
                        <Badge>{KIND_LABEL[item.kind]}</Badge>
                        {item.disclosure === "affiliate" ? <Badge tone="warning">제휴</Badge> : null}
                        {item.disclosure === "sponsored" ? <Badge tone="warning">협찬</Badge> : null}
                        {item.status !== "active" ? <Badge tone="danger">{item.status === "sold_out" ? "품절" : "판매 종료"}</Badge> : null}
                        {price ? <span>{price}</span> : null}
                        {item.seller ? <span>{item.seller}</span> : null}
                      </span>
                    </div>
                    <div className={styles.tools}>
                      <IconButton
                        icon={<ArrowUpIcon />}
                        accessibilityLabel={`${item.title} 위로`}
                        variant="ghost"
                        size="sm"
                        isDisabled={index === 0 || busy}
                        onPress={() => move(item.id, "up")}
                      />
                      <IconButton
                        icon={<ArrowDownIcon />}
                        accessibilityLabel={`${item.title} 아래로`}
                        variant="ghost"
                        size="sm"
                        isDisabled={index === items.length - 1 || busy}
                        onPress={() => move(item.id, "down")}
                      />
                      <Button variant="ghost" size="sm" onPress={() => setEditing(item.id)}>
                        고치기
                      </Button>
                      <Button variant="ghost" size="sm" onPress={() => setDeleting(item)}>
                        삭제
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      ) : editing === null ? (
        <p className={styles.empty}>위 버튼으로 상품·링크·정보·장소를 넣어 주세요.</p>
      ) : null}

      <Dialog
        isOpen={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        variant="danger"
        title="아이템을 삭제할까요?"
        description={deleting ? `‘${deleting.title}’을 지워요. 되돌릴 수 없어요.` : undefined}
        confirmLabel="삭제"
        cancelLabel="취소"
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await deleteItem(deleting.id);
            toast.show({ message: "아이템을 삭제했어요", icon: "success" });
          } catch {
            toast.show({ message: "삭제하지 못했어요", icon: "error" });
          }
          setDeleting(null);
        }}
      />
    </section>
  );
}
