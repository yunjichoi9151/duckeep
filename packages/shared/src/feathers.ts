// 깃털: 덕킵에서만 쓰는 활동 수치(DB public.member_feathers가 센다).
//   글을 올리면 바로 쌓이고(일정 10 · 자랑·추천템 8 · 실시간 소식·후기 3, 하루 50개까지), 다른 회원이 내 일정을 저장하거나
//   내 자랑글에 좋아요를 누르면 2개씩 더 쌓인다. 가려지거나 지운 글의 깃털은 빠진다.
// 단계는 오리가 자라는 순서. 구글 지역 가이드처럼 단계마다 필요한 깃털이 약 세 배씩 늘어난다:
//   첫 일정 하나로 '깨어나는 알', 가끔 올리는 회원이 한 달쯤이면 '아기 오리', 자주 올리는 회원은 반년쯤에 '황금 오리'.

export const FEATHER_RULES = [
  { group: "post", label: "일정 올리기", feathers: 10 },
  { group: "post", label: "굿즈 자랑·추천템 올리기", feathers: 8 },
  { group: "post", label: "실시간 소식·후기 남기기", feathers: 3 },
  { group: "reaction", label: "내 일정을 누가 저장할 때", feathers: 2 },
  { group: "reaction", label: "내 자랑에 좋아요가 올 때", feathers: 2 },
] as const;
/** 글로 받는 깃털의 하루 한도(반응으로 받는 깃털은 따로) */
export const FEATHER_DAILY_POST_CAP = 50;

export const FEATHER_LEVELS = [
  { min: 0, name: "알" },
  { min: 10, name: "깨어나는 알" },
  { min: 50, name: "아기 오리" },
  { min: 200, name: "오리" },
  { min: 600, name: "멋쟁이 오리" },
  { min: 1500, name: "황금 오리" },
] as const;

/** 운영자 계정은 단계 밖의 '운영자 오리'로 보인다(깃털은 그대로 쌓이지만 단계로 표시하지 않는다) */
export const OPERATOR_LEVEL = { step: 7, name: "운영자 오리" } as const;

/** 깃털 수와 운영자 여부 → 그림 단계(1~6, 운영자는 7) */
export function levelStepOf(feathers: number, operator = false): number {
  return operator ? OPERATOR_LEVEL.step : featherLevel(feathers).step;
}

/** 깃털 수 → 지금 단계(1~6)·이름, 다음 단계 이름과 남은 깃털, 이번 단계 안에서 채운 비율(0~1) */
export function featherLevel(feathers: number): { name: string; step: number; next: string | null; left: number | null; progress: number } {
  let i = 0;
  while (i + 1 < FEATHER_LEVELS.length && feathers >= FEATHER_LEVELS[i + 1].min) i++;
  const cur = FEATHER_LEVELS[i];
  const next = FEATHER_LEVELS[i + 1];
  return {
    name: cur.name,
    step: i + 1,
    next: next?.name ?? null,
    left: next ? next.min - feathers : null,
    progress: next ? Math.min(1, Math.max(0, (feathers - cur.min) / (next.min - cur.min))) : 1,
  };
}
