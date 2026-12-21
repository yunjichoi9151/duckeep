// 제보자 수정 기록에서 비교하고 되돌리는 칸
export const REVISION_FIELDS = [
  { key: "title", label: "이름" },
  { key: "kind", label: "종류" },
  { key: "starts_on", label: "시작일" },
  { key: "ends_on", label: "종료일" },
  { key: "starts_at", label: "시각" },
  { key: "month_only", label: "날짜 미정" },
  { key: "place_id", label: "장소" },
  { key: "place_text", label: "장소 이름" },
  { key: "place_url", label: "지도 링크" },
  { key: "source_url", label: "출처" },
  { key: "buy_url", label: "구매 링크" },
  { key: "image_credit", label: "사진 출처" },
  { key: "note", label: "메모" },
  { key: "perks", label: "특전" },
  { key: "perk_note", label: "특전 메모" },
  { key: "image_paths", label: "사진" },
] as const;
