// 자랑 정렬(화면·서버 같이 쓴다). lib/brag.ts는 서버 전용이라 브라우저 코드는 여기서 가져온다.
import type { TagKind } from "@duckeep/shared";

export type RankedBrag = {
  id: number;
  href: string;
  body: string;
  photoUrls: string[];
  author: string | null;
  authorThreads: string | null;
  authorId: string;
  linkUrl: string | null;
  /** 굿즈 이름(검색에 쓴다) */
  nameKo?: string | null;
  nameJa?: string | null;
  createdAt: string;
  tags: { name: string; kind: TagKind }[];
  likes: number;
};

/** 인기순: 좋아요가 많은 순, 같으면 최근 순 */
export function byPopular(a: RankedBrag, b: RankedBrag): number {
  return b.likes - a.likes || b.createdAt.localeCompare(a.createdAt);
}
