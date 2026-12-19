// "iPhone · Safari · 390×844" 같은 짧은 기기 설명(브라우저 전용). 오류 문의·오류 자동 기록이 함께 쓴다.
// 기기를 알아볼 수 있는 고유값은 넣지 않고 종류만 적는다.
export function deviceSummary(): string {
  if (typeof navigator === "undefined") return "";
  const ua = navigator.userAgent;
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "기타";
  const browser = /Threads|Barcelona/.test(ua)
    ? "스레드 앱"
    : /Instagram/.test(ua)
      ? "인스타 앱"
      : /KAKAOTALK/.test(ua)
        ? "카카오톡 앱"
        : /SamsungBrowser/.test(ua)
          ? "삼성 인터넷"
          : /Edg\//.test(ua)
            ? "Edge"
            : /CriOS|Chrome\//.test(ua)
              ? "Chrome"
              : /Safari\//.test(ua)
                ? "Safari"
                : "기타 브라우저";
  const app = window.matchMedia?.("(display-mode: standalone)").matches ? " · 홈 화면 앱" : "";
  return `${os} · ${browser}${app} · ${window.innerWidth}×${window.innerHeight}`;
}
