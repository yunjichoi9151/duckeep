// 로그인 쿠키 이름. 관리자(운영자 이메일 계정)와 회원(카카오·네이버)은 서로 다른 계정이라,
// 같은 쿠키 한 칸을 쓰면 한쪽으로 로그인할 때 다른 쪽 로그인이 지워진다. 관리자 화면은 따로 담는다.
// 회원은 Supabase 기본 이름(sb-<프로젝트>-auth-token)을 그대로 쓴다.
// "sb-"로 시작하고 "-auth-token"이 들어가야 한다(lib/events.ts가 로그인 쿠키가 있는지 이 모양으로 본다).
export const ADMIN_AUTH_COOKIE = "sb-duckeep-admin-auth-token";
