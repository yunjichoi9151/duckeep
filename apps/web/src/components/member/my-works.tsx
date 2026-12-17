"use client";

// 내 정보의 "관심 작품": 고른 작품을 보여 주고 고르기 창을 연다(저장 화면 대신 여기서 관리)
import { favoriteTags } from "@/lib/saved";
import { FavoritePicker, type FandomTag } from "@/components/schedule/favorite-picker";
import styles from "./my-works.module.css";

export function MyWorks({ tags }: { tags: FandomTag[] }) {
  const picked = favoriteTags.useList().filter((f) => f.kind === "work");
  const known = new Set(tags.filter((t) => t.kind === "work").map((t) => t.name));
  return (
    <div className={styles.wrap}>
      {picked.length ? (
        <ul className={styles.list} aria-label="고른 관심 작품">
          {picked.map((f) => (
            <li key={f.id} className={styles.item}>
              {f.id}
              {known.has(f.id) ? null : <span className={styles.pending}>확인 중</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>아직 고른 작품이 없어요. 고르면 홈에서 먼저 보여 주고 새 일정을 알려 드려요.</p>
      )}
      <div>
        <FavoritePicker tags={tags} label={picked.length ? "관심 작품 바꾸기" : "관심 작품 고르기"} />
      </div>
    </div>
  );
}
