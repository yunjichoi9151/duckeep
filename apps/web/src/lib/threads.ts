// 스레드 아이디 다루기. 스레드 아이디는 인스타그램 아이디와 같은 규칙(영문 소문자·숫자·. _, 30자까지)이다.

export const THREADS_HANDLE_PATTERN = /^[a-z0-9._]{1,30}$/;

/** "@Abc", "abc", "https://www.threads.com/@abc" → "abc". 규칙에 맞지 않으면 null */
export function normalizeThreadsHandle(input: string): string | null {
  let v = input.trim();
  const fromUrl = v.match(/threads\.(?:com|net)\/@([^/?#\s]+)/i);
  if (fromUrl) v = fromUrl[1];
  v = v.replace(/^@/, "").toLowerCase();
  return THREADS_HANDLE_PATTERN.test(v) ? v : null;
}

export function threadsProfileUrl(handle: string): string {
  return `https://www.threads.com/@${handle}`;
}
