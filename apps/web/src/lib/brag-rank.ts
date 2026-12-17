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

/**
 * "지금 뜨는" 순: 좋아요를 시간으로 나눈 점수(해커뉴스식). 좋아요가 많아도 오래되면 내려가고,
 * 새 글은 좋아요가 적어도 잠깐 올라온다. 그래서 사람이 적을 때도 칸이 며칠마다 바뀐다.
 * 점수 = (좋아요 + 1) / (지난 시간 + 2)^1.5. 같으면 최근 순.
 */
export function hotScore(b: Pick<RankedBrag, "likes" | "createdAt">, now: number): number {
  const hours = Math.max(0, (now - Date.parse(b.createdAt)) / 3_600_000);
  return (b.likes + 1) / Math.pow(hours + 2, 1.5);
}

/** now: 지금 시각(ms). 기본값으로 Date.now()를 두지 않는다(미리 그리는 화면에서 오류) */
export function byHot(now: number) {
  return (a: RankedBrag, b: RankedBrag) => hotScore(b, now) - hotScore(a, now) || b.createdAt.localeCompare(a.createdAt);
}
