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

const LABEL = /^[^\p{L}\p{N}]*(브랜드|스케일|발매|발매일|가격|출처|사진\s*출처|이미지\s*출처|사진|이미지)\s*[:：]\s*(.*)$/u;
const norm = (s: string) => s.replace(/\s+/g, "").toLowerCase();

/**
 * 소식 글의 첫 줄에서 상품 이름만 남긴다: 끝에 붙는 "실물 전시", "12월 21일 오늘 발매 예정", "예약 개시" 같은 소식 말을 뗀다.
 */
export function cleanTitle(line: string): string {
  let t = line.trim();
  for (let i = 0; i < 3; i++) {
    const before = t;
    t = t
      .replace(/[^\p{L}\p{N})\]」』\-]+$/u, "")
      .replace(/\s*실물\s*전시\s*$/, "")
      .replace(/\s*(\d{4}\s*년\s*)?\d{1,2}\s*월(\s*\d{1,2}\s*일)?(\s*(오늘|내일))?(\s*(발매|판매|예약|출시|출하|추첨))?(\s*(예정|시작|개시|확정))?\s*$/, "")
      .replace(/\s*(오늘|내일)?\s*(발매|판매|예약|출시|출하)\s*(예정|시작|개시|확정)\s*$/, "")
      .replace(/\s*(발매일|출시일|판매일)\s*(공개|확정)\s*$/, "")
      .trim();
    if (t === before) break;
  }
  return t || line.trim();
}

/**
 * 스레드 글을 복사하면 링크가 마크다운 꼴 "[보이는 글자](주소)"로 붙어 온다.
 * - 스레드 안 링크: 주제 태그(serp_type=tags)는 해시태그로, 아이디·올린 시각은 버린다
 * - 바깥 링크: 잘린 글자 대신 주소로(x.com·twitter.com은 추적 값 ?s= 등을 뗀다)
 */
function unwrapLinks(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) =>
      line.replace(/\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g, (_, label: string, href: string) => {
        try {
          let u = new URL(href);
          // 바깥 링크는 l.threads.com/?u=원래주소 로 감싸져 올 때가 있다
          if (u.hostname === "l.threads.com" && u.searchParams.get("u")) u = new URL(u.searchParams.get("u")!);
          if (/(^|\.)threads\.(com|net)$/.test(u.hostname)) {
            return u.searchParams.get("serp_type") === "tags" ? `#${label.replace(/\s+/g, "")}` : "";
          }
          if (/(^|\.)(x|twitter)\.com$/.test(u.hostname)) u.search = "";
          return u.toString();
        } catch {
          return label;
        }
      }),
    )
    .join("\n");
}

/**
 * 링크 없이(글자만) 복사하면 글 머리의 "계정 이름 / 주제 태그 / 1일" 줄이 그대로 따라온다.
 * 맨 앞 몇 줄에서 이런 줄을 걷어 낸다(상품 이름에 섞이지 않게)
 */
function dropPostHeader(lines: string[]): string[] {
  const tags = new Set(lines.flatMap((l) => [...l.matchAll(/#([^\s#]+)/g)].map((m) => m[1])));
  const isHeader = (l: string, i: number) =>
    (i === 0 && /^@?[a-z0-9._]{3,30}$/.test(l)) || // 계정 이름
    /^(\d+\s*(초|분|시간|일|주|개월|년)(\s*전)?|방금|어제|\d{4}[-./]\d{1,2}[-./]\d{1,2}|\d{1,2}\/\d{1,2}\/\d{2,4})$/.test(l) || // 올린 때
    (l.length <= 20 && tags.has(l)); // 글에 붙은 주제 태그
  let i = 0;
  while (i < lines.length && i < 4 && isHeader(lines[i], i)) i++;
  return lines.slice(i);
}

export function parseThreadsPost(text: string, knownTags: string[]): PasteDraft {
  const lines = dropPostHeader(
    unwrapLinks(text)
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean),
  );
  const fields: Record<string, string> = {};
  // 그 밖의 "항목 : 값" 줄(크기·사이즈·판매처 등)은 메모로 넘긴다
  const extra: string[] = [];
  // 첫 항목 줄 전까지의 줄들(상품 이름이 두 줄로 나뉘어 올 때가 있다)
  const head: string[] = [];
  let seenField = false;
  let sourceUrl = "";
  const hashtags: string[] = [];
  for (const line of lines) {
    const m = LABEL.exec(line);
    if (m) {
      // 사진·이미지(출처) 칸은 모두 사진 출처로
      fields[m[1] === "발매일" ? "발매" : /^(사진|이미지)/.test(m[1]) ? "출처" : m[1]] = m[2].trim();
      seenField = true;
      continue;
    }
    const other = /^[^\p{L}\p{N}]*([\p{L} ]{1,8})\s*[:：]\s*(.+)$/u.exec(line);
    if (other && !/^https?$/i.test(other[1].trim())) {
      extra.push(`${other[1].trim()} ${other[2].trim()}`);
      seenField = true;
      continue;
    }
    const url = /(https?:\/\/\S+|(?:www\.)?(?:x|twitter)\.com\/\S+)/i.exec(line);
    if (url && !sourceUrl) {
      // 화면에서 복사하면 긴 주소가 "x.com/abc…"처럼 잘려 온다: 잘린 주소는 쓰지 않는다
      if (!/(…|\.\.\.)$/.test(url[1])) sourceUrl = url[1].startsWith("http") ? url[1] : `https://${url[1]}`;
      continue;
    }
    if (line.startsWith("#")) {
      hashtags.push(...(line.match(/#[^\s#]+/g) ?? []).map((t) => t.slice(1)));
      continue;
    }
    if (!seenField && head.length < 3) head.push(line);
  }
  // 이름: 첫 항목 줄 위의 줄들을 이어 붙이고 끝의 소식 말("예약 시작‼️" 등)을 뗀다
  const title = cleanTitle(head.join(" "));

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
    // 발매 칸은 있는데 날짜가 없거나("미정"·"X"), 발매·제작 결정 소식이면 "발매 시기 미정"(9999년)
    else if ("발매" in fields || /(발매|출시|제작|입체화|상품화)\s*(결정|예정|확정)/.test(head.join(" "))) month = UNDATED_MONTH;
  }

  const price = fields["가격"] && !/^x$/i.test(fields["가격"]) ? fields["가격"] : "";
  const note = [fields["브랜드"] && `브랜드 ${fields["브랜드"]}`, fields["스케일"], price && `가격 ${price}`, ...extra].filter(Boolean).join(" · ").slice(0, 300);

  // 해시태그 중 덕킵에 이미 있는 작품·캐릭터 태그만(띄어쓰기·대소문자는 무시하고 맞춘다)
  const byNorm = new Map(knownTags.map((t) => [norm(t), t]));
  // 해시태그가 없어도 상품 이름에 작품 이름이 들어 있으면 그 태그를 단다("제일복권 원피스 로망스 다운" → 원피스). 두 글자 이상 이름만
  const fromTitle = title ? knownTags.filter((t) => norm(t).length >= 2 && norm(title).includes(norm(t))) : [];
  const tags = [...new Set([...hashtags.map((h) => byNorm.get(norm(h))).filter((t): t is string => !!t), ...fromTitle])].slice(0, 10);

  return { title: title.slice(0, 100), startsOn, month, note, sourceUrl, imageCredit: (fields["출처"] ?? "").replace(/(https?:\/\/|www\.)\S+/g, "").trim().slice(0, 100), tags };
}

/**
 * 스레드 프로필을 스크롤하며 여러 글을 한 번에 복사한 글뭉치를 글 하나씩 나눈다.
 * 글마다 "브랜드 :", "🗓️발매 :" 같은 항목 줄이 이어지므로, 항목 줄 묶음 바로 위의 줄을 그 글의 첫 줄(상품 이름)로 본다.
 * 글 사이에 낀 아이디·"2시간"·좋아요 수 같은 줄은 앞 글 끝에 붙지만, 읽을 때 무시된다.
 */
export function splitThreadsPosts(text: string): string[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const isField = (l: string) => LABEL.test(l);
  const starts: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!isField(lines[i])) continue;
    if (i > 0 && isField(lines[i - 1])) continue; // 항목 줄 묶음의 첫 줄만
    let t = i - 1;
    while (t >= 0 && !lines[t]) t--;
    // 첫 줄이 될 수 없는 줄(해시태그·주소)이면 건너뛴다
    if (t >= 0 && !lines[t].startsWith("#") && !/^https?:|^(?:www\.)?(?:x|twitter)\.com\//i.test(lines[t])) starts.push(t);
  }
  const uniq = [...new Set(starts)].sort((a, b) => a - b);
  return uniq.map((s, k) => lines.slice(s, uniq[k + 1] ?? lines.length).join("\n"));
}

/** 날짜가 얼마나 정해졌는지: 날짜 3 > 월 2 > 연도 1 > 없음 0 */
/** 발매 시기 미정(연도도 모름): 9999년 "월 미정" */
export const UNDATED_MONTH = "9999-00";

export function dateSpecificity(d: { startsOn: string | null; month: string | null }): number {
  if (d.startsOn) return 3;
  if (d.month === UNDATED_MONTH) return 0.5;
  if (d.month) return d.month.endsWith("-00") ? 1 : 2;
  return 0;
}

/** "2027년 1월", "2027년", "12월 21일" 같은 짧은 날짜 글 */
export function draftDateLabel(d: { startsOn: string | null; month: string | null }): string {
  if (d.startsOn) return `${d.startsOn.slice(0, 4)}년 ${Number(d.startsOn.slice(5, 7))}월 ${Number(d.startsOn.slice(8, 10))}일`;
  if (d.month === UNDATED_MONTH) return "발매 시기 미정";
  if (d.month) return d.month.endsWith("-00") ? `${d.month.slice(0, 4)}년 (월 미정)` : `${d.month.slice(0, 4)}년 ${Number(d.month.slice(5, 7))}월 (날짜 미정)`;
  return "발매 정보 없음";
}

// 같은 상품을 가리키는지 비교할 때 빼는 말(소식마다 붙었다 빠졌다 하는 말)
const NOISE = /(\d{4}\s*년|\d{1,2}\s*월\s*\d{1,2}\s*일|\d{1,2}\s*월|오늘|내일|예정|시세|메루카리|개시|시작|실물\s*전시|전시|신작|피규어|굿즈|발매|발표|예약|예약\s*개시|재판|재발매|재판매|출시|공개|확정|정보|논스케일|스케일|공식|일정|소식|&|\+|-|–|—|·|,|\.|!|\?|\(|\)|\[|\]|「|」|『|』|〈|〉|《|》|<|>|～|~|:|：|"|')/g;

// 브랜드·라인 이름(같은 상품을 소식마다 다르게 부르는 경우가 많아 비교에서 뺀다. 제일복권=이치방쿠지 등)
const BRANDS = new Set(
  "반프레스토 반프레 반프레쿠지 프리미엄 반다이 반다이스피리츠 이치방쿠지 제일복권 一番くじ 굿스마일 굿스마일컴퍼니 코토부키야 메가하우스 프라이즈 세가 sega 후류 furyu 타이토 taito 알터 맥스팩토리 프리잉 freeing 넨도로이드 figma 팝업퍼레이드 pop up parade".split(" "),
);

/** 비교용 낱말들(자주 바뀌는 말·브랜드는 빼고) */
function titleWords(title: string): string[] {
  return title
    .toLowerCase()
    .replace(NOISE, " ")
    .split(/\s+/)
    .filter((w) => (w.length >= 2 || /\d/.test(w)) && !BRANDS.has(w));
}

/**
 * 두 상품 이름이 얼마나 닮았는지(0~1): 겹치는 낱말 비율.
 * 양쪽에 서로 없는 낱말이 하나씩이라도 있으면(미도리야 ↔ 바쿠고, vol.2 ↔ vol.3) 다른 상품일 가능성이 커서 크게 깎는다.
 * 한쪽에만 있는 숫자 낱말(2탄·vol.3)도 다른 회차로 보고 깎는다.
 * 한쪽이 다른 쪽을 포함하면(나중 소식에 말이 덧붙거나 빠진 경우) 같은 상품으로 본다.
 */
export function titleSimilarity(a: string, b: string): number {
  const x = new Set(titleWords(a));
  const y = new Set(titleWords(b));
  if (!x.size || !y.size) return 0;
  let both = 0;
  for (const w of x) if (y.has(w)) both++;
  const onlyX = x.size - both;
  const onlyY = y.size - both;
  // 겹치는 낱말이 하나뿐이면(대개 작품 이름: "도쿄구울") 포함 관계로 보지 않고 전체 대비로 센다.
  // 반프레스토 MAXIMATIC 도쿄구울 카네키 ↔ 제일복권 도쿄구울 피규어 & 굿즈 같은 다른 상품이 같은 것으로 묶이지 않게
  const ratio = both >= 2 ? both / Math.min(x.size, y.size) : both / Math.max(x.size, y.size);
  // 한쪽에만 있는 숫자 낱말(2탄, vol.3, 2027)은 다른 회차·버전이라는 뜻일 때가 많다
  const numberOnlyOneSide = [...x].some((w) => !y.has(w) && /\d/.test(w)) || [...y].some((w) => !x.has(w) && /\d/.test(w));
  return (onlyX > 0 && onlyY > 0) || numberOnlyOneSide ? ratio * 0.5 : ratio;
}

/** 이 정도 닮았으면 같은 상품으로 본다 / 이 정도면 비슷하다고만 알린다 */
export const SAME_TITLE = 0.8;
export const SIMILAR_TITLE = 0.4;

export type PastedPost = { key: string; text: string };

/**
 * 스레드에서 글 여러 개를 드래그해 복사한 덩어리를 글마다 나눈다.
 * 글마다 맨 위에 "[아이디](https://www.threads.com/@아이디)" 줄이 붙어 오므로 그 줄을 경계로 삼는다.
 * 글 주소(…/post/…)가 있으면 그걸로 같은 글을 알아본다. 경계 줄이 없으면 통째로 글 하나.
 */
export function splitPastedPosts(text: string): PastedPost[] {
  const lines = text.split(/\r?\n/);
  const author = /^\[[\w.]+\]\(https?:\/\/(www\.)?threads\.(com|net)\/@[\w.]+\/?\)\s*$/;
  const chunks: string[][] = [];
  for (const line of lines) {
    if (author.test(line.trim()) || !chunks.length) chunks.push([]);
    chunks[chunks.length - 1].push(line);
  }
  return chunks
    .map((c) => c.join("\n").trim())
    .filter(Boolean)
    .map((t) => ({ key: /\/post\/([\w-]+)/.exec(t)?.[1] ?? t.slice(0, 200), text: t }));
}
