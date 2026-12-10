"use client";

// 게시물 방문 수를 센다. 페이지는 미리 만들어 둔 것을 보여 주므로, 보는 사람 브라우저에서 한 번 알린다.
import { useEffect } from "react";
import { track } from "./track";

export function ViewTracker({ postId }: { postId: number }) {
  useEffect(() => track({ kind: "view", postId }), [postId]);
  return null;
}
