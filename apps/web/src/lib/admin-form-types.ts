// 관리자 폼 저장 결과. 서버 동작과 화면이 함께 쓴다.
export type ActionState = { ok: boolean; message?: string; errors?: Record<string, string> } | null;
