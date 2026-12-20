"use client";

// 작품 화면 제목 옆 "관심 작품" 단추. 누르면 이 기기의 관심 작품에 넣고 빼며(로그인하면 계정과 맞춰진다),
// 관심 작품은 홈 첫 칩·일정 걸러 보기·새 일정 알림에 쓰인다.
import { Button } from "@otbon/react";
import { StarIcon } from "@/components/icons";
import { track } from "@/components/post/track";
import { favoriteTags } from "@/lib/saved";

export function FavoriteToggle({ name }: { name: string }) {
  const on = !!favoriteTags.useHas(name);
  return (
    <Button
      size="sm"
      variant={on ? "primary" : "secondary"}
      iconStart={<StarIcon filled={on} />}
      aria-pressed={on}
      onPress={() => {
        const now = favoriteTags.toggle({ id: name, kind: "work" });
        if (now) track({ kind: "favorite", tag: name });
      }}
    >
      {on ? "관심 작품" : "관심 작품에 추가"}
    </Button>
  );
}
