// 붙여넣기 할 때 클립보드의 HTML(서식 있는 복사본)을 글자로 바꾼다. 링크는 "[보이는 글자](주소)" 꼴로 남긴다.
// 스레드 글을 복사해 그냥 붙이면 링크가 "x.com/abc…"처럼 잘린 글자만 들어오므로, 원래 주소를 얻으려고 쓴다(브라우저에서만).
const BLOCK = new Set(["DIV", "P", "LI", "BR", "H1", "H2", "H3", "H4", "SECTION", "ARTICLE", "TR"]);

export function clipboardHtmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const out: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      out.push(node.textContent ?? "");
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    if (node.tagName === "SCRIPT" || node.tagName === "STYLE") return;
    if (node.tagName === "A" && node.getAttribute("href")) {
      const label = (node.textContent ?? "").trim();
      // 상대 주소(/@아이디 등)는 스레드 주소로 바꿔 둔다
      let href = node.getAttribute("href")!;
      try {
        href = new URL(href, "https://www.threads.com").toString();
      } catch {
        // 이상한 주소는 그대로
      }
      out.push(label ? `[${label}](${href})` : "");
      return;
    }
    if (node.tagName === "IMG") return;
    node.childNodes.forEach(walk);
    if (BLOCK.has(node.tagName)) out.push("\n");
  };
  walk(doc.body);
  return out
    .join("")
    .split("\n")
    .map((l) => l.trim())
    .filter((l, i, arr) => l || (i > 0 && arr[i - 1]))
    .join("\n")
    .trim();
}
