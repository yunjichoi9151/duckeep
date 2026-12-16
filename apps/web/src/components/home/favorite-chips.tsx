"use client";

// 홈 맨 위 작품 칩. 고른 관심 작품(이 기기 저장)이 있으면 그 칩을, 없으면 많이 찾는 작품을 보여 준다.
// 칩을 누르면 그 작품의 일정·추천·굿즈 자랑이 모인 화면(/tag/이름)으로 간다. 끝의 칩으로 관심 작품을 고른다.
import Link from "next/link";
import { favoriteTags } from "@/lib/saved";
import { StarIcon } from "@/components/icons";
import { FavoritePicker, type FandomTag } from "@/components/schedule/favorite-picker";
import styles from "./home.module.css";

export function FavoriteChips({ popular, fandomTags }: { popular: string[]; fandomTags: FandomTag[] }) {
  const favorites = favoriteTags.useList().map((f) => f.id);
  const names = favorites.length ? favorites : popular;
  if (!names.length && !fandomTags.length) return null;
  const title = favorites.length ? "관심 작품" : "많이 찾는 작품";
  return (
    // 한 줄: 제목 + 작품 칩 + 끝에 "고르기" 칩. 넘치면 옆으로 민다
    <nav className={styles.chips} aria-label={title}>
      <span className={styles.chipsLabel}>{title}</span>
      <ul className={styles.chipRow}>
        {names.slice(0, 12).map((name) => (
          <li key={name}>
            <Link href={`/tag/${encodeURIComponent(name)}`} className={styles.chip}>
              {favorites.length ? <StarIcon filled /> : null}
              {name}
            </Link>
          </li>
        ))}
        <li>
          <FavoritePicker tags={fandomTags} label={favorites.length ? "바꾸기" : "고르기"} trigger="chip" />
        </li>
      </ul>
    </nav>
  );
}
