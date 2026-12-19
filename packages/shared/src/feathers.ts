// 깃털: 덕킵에서만 쓰는 활동 수치. 내가 올린 공개 일정을 다른 회원이 저장하거나, 내 자랑글에 좋아요가 오면 하나씩 쌓인다
// (DB public.member_feathers가 센다. 올린 개수가 아니라 받은 반응이라, 대충 많이 올리는 것보다 쓸모 있는 글이 유리하다).
// 단계는 오리가 자라는 순서: 알 → 아기 오리 → 오리 → 큰 오리 → 황금 오리.

export const FEATHER_LEVELS = [
  { min: 0, name: "알" },
  { min: 5, name: "아기 오리" },
  { min: 20, name: "오리" },
  { min: 60, name: "큰 오리" },
  { min: 150, name: "황금 오리" },
] as const;

/** 깃털 수 → 지금 단계와 다음 단계까지 남은 깃털(마지막 단계면 null) */
export function featherLevel(feathers: number): { name: string; step: number; next: string | null; left: number | null } {
  let i = 0;
  while (i + 1 < FEATHER_LEVELS.length && feathers >= FEATHER_LEVELS[i + 1].min) i++;
  const next = FEATHER_LEVELS[i + 1];
  return { name: FEATHER_LEVELS[i].name, step: i + 1, next: next?.name ?? null, left: next ? next.min - feathers : null };
}
