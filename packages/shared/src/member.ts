// 회원 활동명 규칙. 웹(가입 마무리·활동명 바꾸기)과 앱이 같은 기준으로 확인한다.

/** 활동명 규칙: 2~20자, 한글·영문·숫자·. _ - */
export const NICKNAME_PATTERN = /^[0-9A-Za-z가-힣._-]{2,20}$/;

/** 다른 사람이 오해할 만한 활동명(운영자·덕킵 사칭)은 막는다 */
const RESERVED_NICKNAME = /덕킵|duckeep|운영자|관리자|admin|official|공식/i;

/** 쓸 수 없는 활동명이면 이유, 괜찮으면 null */
export function nicknameProblem(nickname: string): string | null {
  if (!NICKNAME_PATTERN.test(nickname)) return "2~20자의 한글·영문·숫자와 . _ - 만 쓸 수 있어요";
  if (RESERVED_NICKNAME.test(nickname)) return "운영자로 오해할 수 있는 이름은 쓸 수 없어요";
  return null;
}
