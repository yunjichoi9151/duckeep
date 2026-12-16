"use client";

// 최애 즐겨찾기(작품·캐릭터). 이 기기에 저장하고, 홈의 이번 주 일정과 일정 페이지 "내 최애만"에 쓴다.
import { Button, toast } from "@otbon/react";
import { StarIcon } from "@/components/icons";
import { track } from "@/components/post/track";
import { favoriteTags } from "@/lib/saved";

export function FavoriteButton({ name, kind }: { name: string; kind: "work" | "character" }) {
  const on = favoriteTags.useHas(name);
  return (
    <Button
      variant="outline"
      size="sm"
      iconStart={<StarIcon filled={!!on} />}
      aria-pressed={!!on}
      onPress={() => {
        const now = favoriteTags.toggle({ id: name, kind });
        if (now) track({ kind: "favorite", tag: name });
        toast.show({ message: now ? `#${name}을(를) 최애로 즐겨찾기했어요. 홈에서 이 일정을 먼저 보여 줘요` : "즐겨찾기를 풀었어요", icon: "success" });
      }}
    >
      {on ? "최애 즐겨찾기함" : "최애로 즐겨찾기"}
    </Button>
  );
}
