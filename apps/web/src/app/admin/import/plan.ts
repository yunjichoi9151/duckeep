// 스레드 글 가져오기: 글뭉치를 글 하나씩 나누고, 같은 상품 소식끼리 묶고, 이미 있는 일정과 맞춰 본다(서버·화면 공용, 순수 함수).
import { isUndated } from "@duckeep/shared";
import {
  dateSpecificity,
  draftDateLabel,
  parseThreadsPost,
  SAME_TITLE,
  SIMILAR_TITLE,
  titleSimilarity,
  type PasteDraft,
} from "@/lib/threads-paste";

export type ExistingSchedule = {
  id: number;
  title: string;
  starts_on: string;
  ends_on: string | null;
  month_only: boolean;
  source_url: string | null;
  image_credit: string | null;
  note: string;
  status: string;
  tags: string[];
  reporter: string | null;
};

export type ImportAction = "new" | "update" | "skip";

export type ImportItem = {
  key: string;
  draft: PasteDraft;
  /** 이 글뭉치 안에서 같은 상품으로 묶인 소식 수 */
  merged: number;
  match: { id: number; title: string; period: string; score: number; changes: string[]; status: string } | null;
  action: ImportAction;
  /** 왜 이 처리를 골랐는지 한 줄 */
  why: string;
};

/** 기존 일정의 날짜가 얼마나 정해졌는지(날짜 3, 월 2, 연도 1) */
function existingSpecificity(e: Pick<ExistingSchedule, "month_only" | "ends_on" | "starts_on">): number {
  if (isUndated(e.starts_on, e.month_only)) return 0.5;
  return e.month_only ? (e.ends_on ? 1 : 2) : 3;
}

export function existingDraftDate(e: Pick<ExistingSchedule, "starts_on" | "ends_on" | "month_only">): { startsOn: string | null; month: string | null } {
  if (!e.month_only) return { startsOn: e.starts_on, month: null };
  return { startsOn: null, month: e.ends_on ? `${e.starts_on.slice(0, 4)}-00` : e.starts_on.slice(0, 7) };
}

/** 날짜 후보 → schedules 칸 */
export function dateColumns(d: { startsOn: string | null; month: string | null }) {
  if (d.startsOn) return { starts_on: d.startsOn, ends_on: null, month_only: false, starts_at: null };
  if (d.month?.endsWith("-00")) {
    const y = d.month.slice(0, 4);
    return { starts_on: `${y}-01-01`, ends_on: `${y}-12-31`, month_only: true, starts_at: null };
  }
  return { starts_on: `${d.month}-01`, ends_on: null, month_only: true, starts_at: null };
}

/**
 * 기존 일정을 새 소식으로 고칠 때 바뀌는 것. 비어 있는 칸만 채우고, 날짜는 더 정해졌거나(연도 → 월 → 날짜) 같은 정도에서 달라졌을 때만 바꾼다.
 */
export function planUpdate(e: ExistingSchedule, d: PasteDraft, reporter: string | null) {
  const patch: Record<string, unknown> = {};
  const changes: string[] = [];
  const newSpec = dateSpecificity(d);
  const oldSpec = existingSpecificity(e);
  const oldDate = existingDraftDate(e);
  const sameDate = (oldDate.startsOn ?? oldDate.month) === (d.startsOn ?? d.month);
  if (newSpec > oldSpec || (newSpec === oldSpec && newSpec > 0 && !sameDate)) {
    Object.assign(patch, dateColumns(d));
    changes.push(`날짜 ${draftDateLabel(oldDate)} → ${draftDateLabel(d)}${newSpec === oldSpec ? " (연기·변경됐을 수 있어요)" : ""}`);
  }
  if (!e.note && d.note) {
    patch.note = d.note;
    changes.push("메모 채우기");
  }
  if (!e.source_url && d.sourceUrl) {
    patch.source_url = d.sourceUrl;
    changes.push("출처 링크 채우기");
  }
  if (!e.image_credit && d.imageCredit) {
    patch.image_credit = d.imageCredit;
    changes.push("사진 출처 채우기");
  }
  const addTags = d.tags.filter((t) => !e.tags.includes(t));
  if (addTags.length) changes.push(`작품 태그 추가: ${addTags.join(", ")}`);
  const setReporter = !e.reporter && !!reporter;
  if (setReporter) changes.push(`제보자 @${reporter}`);
  return { patch, changes, addTags, setReporter };
}

/** 글뭉치 → 처리 후보 목록 */
export function planImport(texts: string[], knownTags: string[], existing: ExistingSchedule[], reporter: string | null): ImportItem[] {
  // 글마다 통째로 읽는다(항목 줄 사이에 모르는 줄이 끼어도 나누지 않는다). 발매 정보가 없는 글(시세·후기 등)은 뺀다
  const drafts = texts.map((t) => parseThreadsPost(t, knownTags)).filter((d) => d.title && dateSpecificity(d) > 0);

  // 같은 상품 소식끼리 묶는다(위에 있는 글이 최신). 날짜는 가장 많이 정해진 것, 나머지 칸은 최신 글부터 채운다
  const groups: PasteDraft[][] = [];
  for (const d of drafts) {
    const g = groups.find((list) => list.some((x) => titleSimilarity(x.title, d.title) >= SAME_TITLE));
    if (g) g.push(d);
    else groups.push([d]);
  }

  return groups.map((list, i) => {
    const best = [...list].sort((a, b) => dateSpecificity(b) - dateSpecificity(a))[0];
    const draft: PasteDraft = {
      // 이름: 소식 말을 뗀 이름 중 가장 자세한 것(낱말이 많은 것)
      title: [...list].sort((a, b) => b.title.length - a.title.length)[0].title,
      startsOn: best.startsOn,
      month: best.month,
      note: list.find((x) => x.note)?.note ?? "",
      // 출처: 공식 사이트 주소가 있으면 그것, 없으면 트위터 주소
      sourceUrl: (list.find((x) => x.sourceUrl && !/\/\/(www\.)?(x|twitter)\.com\//.test(x.sourceUrl)) ?? list.find((x) => x.sourceUrl))?.sourceUrl ?? "",
      imageCredit: list.find((x) => x.imageCredit)?.imageCredit ?? "",
      tags: [...new Set(list.flatMap((x) => x.tags))],
    };

    // 이미 있는 일정과 맞춰 본다: 출처 주소가 같으면 확실히 같은 것, 아니면 이름이 가장 닮은 것
    let match: { e: ExistingSchedule; score: number } | null = null;
    for (const e of existing) {
      const score = draft.sourceUrl && e.source_url === draft.sourceUrl ? 1 : Math.max(...list.map((x) => titleSimilarity(x.title, e.title)));
      if (score >= SIMILAR_TITLE && (!match || score > match.score)) match = { e, score };
    }
    const plan = match ? planUpdate(match.e, draft, reporter) : null;
    const period = match ? draftDateLabel(existingDraftDate(match.e)) : "";

    let action: ImportAction;
    let why: string;
    if (dateSpecificity(draft) === 0) {
      action = "skip";
      why = "발매 정보가 없는 글이에요(전시 소식 등)";
    } else if (match && match.score >= SAME_TITLE) {
      action = plan!.changes.length ? "update" : "skip";
      why = plan!.changes.length ? "이미 있는 일정의 새 소식이에요" : "이미 있는 일정과 같아요(바뀐 내용 없음)";
    } else {
      action = "new";
      why = match ? "비슷한 일정이 있어요. 같은 상품이면 '기존 일정 고치기'를 골라 주세요" : "새 일정이에요";
    }
    return {
      key: `${i}-${draft.title}`,
      draft,
      merged: list.length,
      match: match ? { id: match.e.id, title: match.e.title, period, score: Math.round(match.score * 100) / 100, changes: plan!.changes, status: match.e.status } : null,
      action,
      why,
    };
  });
}
