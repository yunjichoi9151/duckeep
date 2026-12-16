"use client";

// 홈 맨 위 최애 칩. 등록한 최애(이 기기 저장)가 있으면 그 칩을, 없으면 많이 찾는 이름을 보여 준다.
// 칩을 누르면 그 최애의 일정·게시물·자랑이 모인 화면(/tag/이름)으로 간다.
import { Tag, TagGroup } from "@otbon/react";
import { favoriteTags } from "@/lib/saved";
import { StarIcon } from "@/components/icons";
import { FavoritePicker, type FandomTag } from "@/components/schedule/favorite-picker";
import styles from "./home.module.css";

export function FavoriteChips({ popular, fandomTags }: { popular: string[]; fandomTags: FandomTag[] }) {
  const favorites = favoriteTags.useList().map((f) => f.id);
  const names = favorites.length ? favorites : popular;
  if (!names.length && !fandomTags.length) return null;
  return (
    <div className={styles.chips}>
      {/* 검색창을 머리글 돋보기 하나로 줄여서, 칩이 무엇인지 짧은 제목으로 알려 준다 */}
      <p className={styles.chipsLabel}>{favorites.length ? "내 최애" : "많이 찾는 최애"}</p>
      <TagGroup label={favorites.length ? "내 최애" : "많이 찾는 최애"}>
        {names.slice(0, 12).map((name) => (
          <Tag key={name} id={name} href={`/tag/${encodeURIComponent(name)}`} icon={favorites.length ? <StarIcon filled /> : undefined}>
            {name}
          </Tag>
        ))}
      </TagGroup>
      {/* 최애를 어디서 고르는지 바로 보이게: 칩 옆에서 시트로 고른다 */}
      <div className={styles.chipsAction}>
        <FavoritePicker tags={fandomTags} label={favorites.length ? "최애 바꾸기" : "내 최애 고르기"} />
      </div>
    </div>
  );
}
