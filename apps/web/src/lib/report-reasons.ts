// 신고 이유. 신고 창과 운영자 신고 목록이 함께 쓴다(DB reports.reason과 같은 값)
export const REPORT_REASONS = {
  wrong: "날짜·장소가 틀렸어요",
  trade: "양도·거래 글이에요",
  spam: "광고·홍보예요",
  copyright: "남의 사진·글을 허락 없이 썼어요",
  privacy: "개인정보가 들어 있어요",
  abuse: "욕설·비방이 있어요",
  adult: "청소년에게 부적절해요",
  rights: "다른 권리를 침해해요",
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;
