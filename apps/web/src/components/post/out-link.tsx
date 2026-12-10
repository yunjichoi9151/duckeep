"use client";

// 아이템의 바깥 링크. 실제 판매·안내 주소로 바로 연결하고(중간 이동 페이지 없음), 누른 횟수만 따로 알린다.
// 제휴·협찬 링크는 검색엔진에 광고 링크라고 알린다(rel="sponsored").
import type { ReactNode } from "react";
import { track } from "./track";

type Props = {
  href: string;
  postId: number;
  itemId: number;
  isSponsored: boolean;
  isPreview: boolean;
  className: string;
  children: ReactNode;
};

export function OutLink({ href, postId, itemId, isSponsored, isPreview, className, children }: Props) {
  return (
    <a
      href={href}
      target="_blank"
      rel={isSponsored ? "noopener sponsored nofollow" : "noopener"}
      className={className}
      onClick={isPreview ? undefined : () => track({ kind: "click", postId, itemId })}
    >
      {children}
    </a>
  );
}
