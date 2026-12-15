// 회원 로그인 켜기·끄기. 카카오·스레드 앱 심사와 Supabase 설정을 마친 뒤 배포 환경변수로 켠다.
// 둘 다 꺼져 있으면 회원 기능(로그인·좋아요·제보·신고)은 화면에 나오지 않고, 지금처럼 이 기기에만 저장한다.
export const LOGIN_PROVIDERS = {
  kakao: process.env.NEXT_PUBLIC_KAKAO_LOGIN === "true",
  threads: process.env.NEXT_PUBLIC_THREADS_LOGIN === "true",
} as const;

export const MEMBERS_ENABLED = LOGIN_PROVIDERS.kakao || LOGIN_PROVIDERS.threads;

/** Supabase에 만든 스레드 로그인 이름(Custom OAuth provider). 대시보드에서 같은 이름으로 만든다 */
export const THREADS_PROVIDER = "custom:threads";

/** 활동명 규칙: 2~20자, 한글·영문·숫자·. _ - */
export const NICKNAME_PATTERN = /^[0-9A-Za-z가-힣._-]{2,20}$/;
