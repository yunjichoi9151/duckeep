// 개발자 도구(F12)에서 복사한 스레드 화면 HTML → 글 하나씩의 텍스트(브라우저에서만 쓴다. DOMParser는 스크립트를 실행하지 않는다).
// 글자로 복사할 때와 달리 잘리지 않은 링크 주소(l.threads.com/?u=… 안의 원래 주소)를 얻을 수 있다.
// 클래스 이름은 자주 바뀌어서 쓰지 않고, 구조(글 링크 /post/, dir="auto" 글 줄, role="button")로만 읽는다.

/** l.threads.com/?u=원래주소 → 원래 주소(x.com·twitter.com은 추적 값 ?s= 등을 뗀다) */
function realUrl(href: string): string | null {
  try {
    const u = new URL(href, "https://www.threads.com");
    const target = u.hostname === "l.threads.com" ? u.searchParams.get("u") : href;
    if (!target) return null;
    const t = new URL(target);
    if (/(^|\.)(x|twitter)\.com$/.test(t.hostname)) t.search = "";
    return t.toString();
  } catch {
    return null;
  }
}

export function looksLikeHtml(text: string): boolean {
  return /^\s*</.test(text) && /<\/(div|span|a)>/i.test(text);
}

/** 스레드 HTML을 글마다 나눈 텍스트로. 화면에 그려진 글만 들어 있다(스크롤해서 안 보인 글은 비어 있다) */
export function threadsHtmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  // 글 하나 = 글 링크(/@아이디/post/…)를 가진 가장 작은 덩어리
  const posts = [...doc.querySelectorAll<HTMLElement>('[data-pressable-container="true"]')];
  const roots = posts.length ? posts : [doc.body];
  const out: string[] = [];
  for (const root of roots) {
    // 링크는 잘린 글자 대신 원래 주소로 바꿔 둔다
    for (const a of root.querySelectorAll<HTMLAnchorElement>('a[href*="l.threads.com"], a[target="_blank"]')) {
      const url = realUrl(a.getAttribute("href") ?? "");
      if (url) a.replaceWith(doc.createTextNode(url));
    }
    // 글 줄: dir="auto" 글자 중 링크(아이디·주제 태그)·올린 시각·단추(좋아요 수)가 아닌 것, 바깥 것만
    const lines = [...root.querySelectorAll<HTMLElement>('span[dir="auto"]')]
      .filter((el) => !el.closest("a, [role='button']") && !el.querySelector("time") && !el.parentElement?.closest('span[dir="auto"]'))
      .map((el) => (el.textContent ?? "").trim())
      .filter(Boolean);
    if (lines.length) out.push(lines.join("\n"));
  }
  return out.join("\n\n");
}
