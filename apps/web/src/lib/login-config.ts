// 회원 로그인 켜기·끄기. 각 서비스의 앱 설정(과 검수)을 마친 뒤 배포 환경변수로 켠다.
// 모두 꺼져 있으면 회원 기능(로그인·좋아요·제보·자랑·신고)은 화면에 나오지 않고, 지금처럼 이 기기에만 저장한다.
// 스레드는 메타 비즈니스 인증(사업자)이 있어야 일반 사용자에게 열 수 있어서, 자리만 두고 꺼 둔다.
export const LOGIN_PROVIDERS = {
  kakao: process.env.NEXT_PUBLIC_KAKAO_LOGIN === "true",
  naver: process.env.NEXT_PUBLIC_NAVER_LOGIN === "true",
  threads: process.env.NEXT_PUBLIC_THREADS_LOGIN === "true",
} as const;

export const MEMBERS_ENABLED = LOGIN_PROVIDERS.kakao || LOGIN_PROVIDERS.naver || LOGIN_PROVIDERS.threads;

/** Supabase에 만든 스레드 로그인 이름(Custom OAuth provider). 대시보드에서 같은 이름으로 만든다 */
export const THREADS_PROVIDER = "custom:threads";

/** 활동명 규칙: 2~20자, 한글·영문·숫자·. _ - */
export const NICKNAME_PATTERN = /^[0-9A-Za-z가-힣._-]{2,20}$/;

/**
 * 회원이 될 수 있는 로그인인지(카카오·네이버·스레드). app_metadata는 사용자가 바꿀 수 없다.
 * 카카오·네이버는 덕킵 서버가 계정을 만들며 login: "kakao" | "naver"를 붙인다(Supabase가 providers를 email로 덮어쓰므로 따로 둔다).
 * DB 정책(members_social_only)과 같은 기준이다.
 */
export function isSocialLogin(appMetadata: unknown): boolean {
  const meta = (appMetadata ?? {}) as { providers?: unknown; login?: unknown };
  if (meta.login === "kakao" || meta.login === "naver") return true;
  return Array.isArray(meta.providers) && meta.providers.some((p) => p === THREADS_PROVIDER);
}
