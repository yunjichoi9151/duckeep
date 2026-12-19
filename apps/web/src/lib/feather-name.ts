// 깃털 단계 번호(1~6) → 이름(오리 표시에 마우스를 올리면 보이는 말)
import { FEATHER_LEVELS } from "@duckeep/shared";

export const featherLevelName = (step: number) => FEATHER_LEVELS[Math.min(FEATHER_LEVELS.length, Math.max(1, step)) - 1].name;
