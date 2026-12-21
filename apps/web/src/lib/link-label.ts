// 바깥 링크 주소를 사람이 읽는 이름으로. 일정의 출처 줄에 쓴다.
/** 출처 링크 주소 → "@계정 · X" 같은 이름. 아는 SNS가 아니면 사이트 주소 */
export function describeLink(url: string): { main: string; sub: string } {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^(www|m|mobile)\./, "");
    const first = decodeURIComponent(u.pathname.split("/").filter(Boolean)[0] ?? "");
    const sns: [RegExp, string, (p: string) => string | null][] = [
      [/^(x|twitter)\.com$/, "X", (p) => (p && !["i", "home", "search", "hashtag"].includes(p) ? `@${p}` : null)],
      [/^instagram\.com$/, "인스타그램", (p) => (p && !["p", "reel", "explore", "stories"].includes(p) ? `@${p}` : null)],
      [/^threads\.(net|com)$/, "스레드", (p) => (p.startsWith("@") ? p : null)],
      [/^youtube\.com$/, "유튜브", (p) => (p.startsWith("@") ? p : null)],
      [/^blog\.naver\.com$/, "네이버 블로그", (p) => p || null],
    ];
    const hit = sns.find(([re]) => re.test(host));
    if (hit) {
      const account = hit[2](first);
      return { main: account ?? hit[1], sub: account ? `${hit[1]} 출처` : "출처" };
    }
    return { main: host, sub: "출처" };
  } catch {
    return { main: "출처", sub: url };
  }
}
