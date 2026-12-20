// 후기 묶음 이름: 판매는 "구매 후기", 애니(극장판·TV)는 "관람 후기", 그 밖(행사)은 "다녀온 후기"
import { isAnimeKind } from "@duckeep/shared";

export function reviewLabel(kind?: string | null): string {
  if (kind === "release" || kind === "preorder") return "구매 후기";
  if (isAnimeKind(kind)) return "관람 후기";
  return "다녀온 후기";
}
