"use client";

// 홈 맨 위 최애 칩. 즐겨찾기한 최애(이 기기 저장)가 있으면 그 칩을, 없으면 많이 찾는 이름을 보여 준다.
// 칩을 누르면 그 최애의 일정·게시물·자랑이 모인 화면(/tag/이름)으로 간다.
import { Tag, TagGroup } from "@otbon/react";
import { favoriteTags } from "@/lib/saved";
import { StarIcon } from "@/components/icons";
import styles from "./home.module.css";

export function FavoriteChips({ popular }: { popular: string[] }) {
  const favorites = favoriteTags.useList().map((f) => f.id);
  const names = favorites.length ? favorites : popular;
  if (!names.length) return null;
  return (
    <div className={styles.chips}>
      <TagGroup label={favorites.length ? "내 최애" : "많이 찾는 최애"}>
        {names.slice(0, 12).map((name) => (
          <Tag key={name} id={name} href={`/tag/${encodeURIComponent(name)}`} icon={favorites.length ? <StarIcon filled /> : undefined}>
            {name}
          </Tag>
        ))}
      </TagGroup>
    </div>
  );
}
