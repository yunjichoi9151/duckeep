// 일정 특전 단계: "조건 → 받는 것" 여러 줄. DB에는 jsonb 배열로 둔다.
export type Perk = { condition: string; reward: string };

export const PERK_MAX = 10;
export const PERK_TEXT_MAX = 80;

/** DB나 폼에서 온 값을 안전한 특전 목록으로(빈 줄·너무 긴 글은 거른다) */
export function parsePerks(raw: unknown): Perk[] {
  let value = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw || "[]");
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];
  return value
    .map((p) => ({
      condition: typeof p?.condition === "string" ? p.condition.trim().slice(0, PERK_TEXT_MAX) : "",
      reward: typeof p?.reward === "string" ? p.reward.trim().slice(0, PERK_TEXT_MAX) : "",
    }))
    .filter((p) => p.reward)
    .slice(0, PERK_MAX);
}
