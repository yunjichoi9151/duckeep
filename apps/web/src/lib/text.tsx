// 화면에 보여 줄 글자 다듬기
import type { ReactNode } from "react";

/**
 * "30,000원"처럼 쉼표가 든 숫자가 줄바꿈으로 나뉘지 않게 한다.
 * 아이폰 Safari는 word-break: keep-all이어도 숫자 쉼표 뒤에서 "30, / 000원"으로 끊고,
 * 보이지 않는 이음 문자(U+2060)도 무시한다. 그래서 숫자를 white-space: nowrap 칸으로 감싼다.
 * 보여 주기에만 쓴다(검색·저장하는 값에는 쓰지 않는다).
 */
export function keepNumbers(text: string): ReactNode {
  const parts = text.split(/(\d+(?:,\d+)+)/);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} style={{ whiteSpace: "nowrap" }}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}
