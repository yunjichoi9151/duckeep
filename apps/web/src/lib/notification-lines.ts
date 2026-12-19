// 알림함에 남기는 알림의 모양(서버·화면 공용). notifications.kind / notifications.lines에 그대로 들어간다.
// 기기 알림은 title·body 글자로 보내고, 알림함은 lines로 줄마다 시각·배지·제목·받은 이유를 그린다.

export type NoteKind = "briefing" | "soon" | "fresh" | "operator" | "reaction" | "other";

/** 알림 한 줄 = 일정 하나 */
export type NoteLine = {
  /** 일정 번호(눌러서 여는 곳, 내려간 일정 확인에 쓴다) */
  id: number;
  /** "14:00" — 시작 시각이 있는 날에만 */
  time: string | null;
  /** "오픈", "판매 시작", "새 일정" 등 */
  badge: string | null;
  /** 보낼 때의 일정 제목(알림함은 지금 제목이 있으면 그걸 쓴다) */
  title: string;
  /** 이 회원이 저장한 일정이라서 받았는지 */
  saved: boolean;
  /** 관심 작품이라서 받았다면 그 작품 이름들 */
  works: string[];
};

/** 받은 이유 한 줄: "저장한 일정" / "관심 작품 치이카와" */
export function reasonOf(line: Pick<NoteLine, "saved" | "works">): string | null {
  if (line.saved) return "저장한 일정";
  if (line.works.length) return `관심 작품 ${line.works.slice(0, 2).join(", ")}${line.works.length > 2 ? ` 외 ${line.works.length - 2}` : ""}`;
  return null;
}

/** DB에서 읽은 lines(json)를 믿을 수 있는 모양으로 거른다 */
export function readLines(raw: unknown): NoteLine[] {
  if (!Array.isArray(raw)) return [];
  const out: NoteLine[] = [];
  for (const v of raw) {
    if (!v || typeof v !== "object") continue;
    const o = v as Record<string, unknown>;
    if (typeof o.id !== "number" || typeof o.title !== "string") continue;
    out.push({
      id: o.id,
      time: typeof o.time === "string" ? o.time : null,
      badge: typeof o.badge === "string" ? o.badge : null,
      title: o.title,
      saved: o.saved === true,
      works: Array.isArray(o.works) ? o.works.filter((w): w is string => typeof w === "string") : [],
    });
  }
  return out;
}

export const NOTE_KINDS: readonly NoteKind[] = ["briefing", "soon", "fresh", "operator", "reaction", "other"];
export const asNoteKind = (v: unknown): NoteKind => (NOTE_KINDS.includes(v as NoteKind) ? (v as NoteKind) : "other");
