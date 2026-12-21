// 스레드 발매 정보 글을 붙여넣으면 일정 칸 후보로 나눈다(규칙으로 읽고, AI는 쓰지 않는다).
// 이런 꼴의 글을 기준으로 한다(협업 계정 글):
//   첫 줄: 상품 이름(끝의 "실물 전시"는 뺀다)
//   브랜드 : … / 스케일 : … / 🗓️발매 : 2026년 12월 21일(또는 2027년 1월, 2027년) / 💰가격 : … / 📸출처 : … 다음 줄 x.com/… / #해시태그
// 결과는 후보일 뿐이고, 관리자가 확인·고친 뒤 저장한다.

export type PasteDraft = {
  title: string;
  startsOn: string | null;
  /** "2027-03" 또는 연도만이면 "2027-00" */
  month: string | null;
  note: string;
  sourceUrl: string;
  imageCredit: string;
  tags: string[];
};

const LABEL = /^[^\p{L}\p{N}]*(브랜드|스케일|발매|발매일|가격|출처|사진 출처)\s*[:：]\s*(.*)$/u;
const norm = (s: string) => s.replace(/\s+/g, "").toLowerCase();

export function parseThreadsPost(text: string, knownTags: string[]): PasteDraft {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const fields: Record<string, string> = {};
  let title = "";
  let sourceUrl = "";
  const hashtags: string[] = [];
  for (const line of lines) {
    const m = LABEL.exec(line);
    if (m) {
      fields[m[1] === "발매일" ? "발매" : m[1] === "사진 출처" ? "출처" : m[1]] = m[2].trim();
      continue;
    }
    const url = /(https?:\/\/\S+|(?:www\.)?(?:x|twitter)\.com\/\S+)/i.exec(line);
    if (url && !sourceUrl) {
      sourceUrl = url[1].startsWith("http") ? url[1] : `https://${url[1]}`;
      continue;
    }
    if (line.startsWith("#")) {
      hashtags.push(...(line.match(/#[^\s#]+/g) ?? []).map((t) => t.slice(1)));
      continue;
    }
    if (!title) title = line.replace(/\s*실물\s*전시\s*$/, "").trim();
  }

  // 발매: "2026년 12월 21일" → 날짜, "2027년 1월" → 그달(날짜 미정), "2027년" → 그해(월 미정)
  let startsOn: string | null = null;
  let month: string | null = null;
  const rel = fields["발매"] ?? "";
  const d = /(\d{4})\s*년\s*(\d{1,2})\s*월(?:\s*(\d{1,2})\s*일)?/.exec(rel);
  if (d) {
    const mm = d[2].padStart(2, "0");
    if (d[3]) startsOn = `${d[1]}-${mm}-${d[3].padStart(2, "0")}`;
    else month = `${d[1]}-${mm}`;
  } else {
    const y = /(\d{4})\s*년/.exec(rel);
    if (y) month = `${y[1]}-00`;
  }

  const price = fields["가격"] && !/^x$/i.test(fields["가격"]) ? fields["가격"] : "";
  const note = [fields["브랜드"] && `브랜드 ${fields["브랜드"]}`, fields["스케일"], price && `가격 ${price}`].filter(Boolean).join(" · ").slice(0, 300);

  // 해시태그 중 덕킵에 이미 있는 작품·캐릭터 태그만(띄어쓰기·대소문자는 무시하고 맞춘다)
  const byNorm = new Map(knownTags.map((t) => [norm(t), t]));
  const tags = [...new Set(hashtags.map((h) => byNorm.get(norm(h))).filter((t): t is string => !!t))].slice(0, 10);

  return { title: title.slice(0, 100), startsOn, month, note, sourceUrl, imageCredit: (fields["출처"] ?? "").slice(0, 100), tags };
}
