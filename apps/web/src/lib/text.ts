// 화면에 보여 줄 글자 다듬기

/**
 * "30,000원"처럼 숫자 사이 쉼표에서 줄이 나뉘지 않게 한다.
 * 휴대폰 브라우저(특히 Safari)는 word-break: keep-all이어도 숫자 쉼표 뒤를 줄바꿈 자리로 보고
 * "30, / 000원"으로 끊는다. 쉼표 뒤에 보이지 않는 이음 문자(U+2060 WORD JOINER)를 넣어 붙여 둔다.
 * 보여 주기에만 쓴다(검색·저장하는 값에는 넣지 않는다).
 */
export function keepNumbers(text: string): string {
  return text.replace(/(\d),(?=\d)/g, "$1,⁠");
}
