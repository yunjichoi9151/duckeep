"use client";

// 찜하기. 이 기기에만 저장되고, 머리글의 찜(/saved)에서 다시 볼 수 있다.
import { Button, toast } from "@otbon/react";
import { BookmarkIcon } from "@/components/icons";
import { toggleSaved, useIsSaved, type SavedPost } from "@/lib/saved";
import { track } from "./track";

export function SaveButton({ post }: { post: Omit<SavedPost, "savedAt"> }) {
  const saved = useIsSaved(post.id);
  return (
    <Button
      variant="neutral"
      size="sm"
      iconStart={<BookmarkIcon filled={!!saved} />}
      aria-pressed={!!saved}
      onPress={() => {
        const now = toggleSaved(post);
        if (now) track({ kind: "save", postId: post.id });
        toast.show({ message: now ? "저장했어요. 위쪽 저장에서 다시 볼 수 있어요" : "저장을 풀었어요", icon: "success" });
      }}
    >
      {saved ? "저장함" : "저장"}
    </Button>
  );
}
