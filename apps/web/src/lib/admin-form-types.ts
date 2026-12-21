// 관리자 폼 저장 결과. 서버 동작과 화면이 함께 쓴다.
/** to: 저장이 끝나면 화면이 옮겨 갈 주소(서버가 redirect로 다음 화면까지 그려 보내면 응답이 길어져 중간에 끊길 수 있어 화면이 옮긴다) */
export type ActionState = { ok: boolean; message?: string; errors?: Record<string, string>; to?: string; savedId?: number } | null;
