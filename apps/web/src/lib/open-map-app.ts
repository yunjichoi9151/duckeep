// 폰에서 "네이버지도" 버튼: 앱이 있으면 앱으로, 없으면 웹으로 연다(브라우저 전용).
// - 안드로이드: intent:// (앱이 없으면 browser_fallback_url의 웹 주소로 바로 간다)
// - 아이폰: nmap:// 를 먼저 열고, 1.5초 뒤에도 이 화면이 그대로면(앱이 없으면) 웹을 연다
// - 컴퓨터: 웹
const APP_NAME = "www.duckeep.com";

export function openNaverMap(query: string) {
  const web = query ? `https://map.naver.com/p/search/${encodeURIComponent(query)}` : "https://map.naver.com";
  const app = query ? `nmap://search?query=${encodeURIComponent(query)}&appname=${APP_NAME}` : `nmap://map?appname=${APP_NAME}`;
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) {
    const path = app.replace("nmap://", "");
    window.location.href = `intent://${path}#Intent;scheme=nmap;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.nhn.android.nmap;S.browser_fallback_url=${encodeURIComponent(web)};end`;
    return;
  }
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) {
    const started = Date.now();
    window.location.href = app;
    window.setTimeout(() => {
      // 앱으로 넘어갔으면 화면이 가려져 있다
      if (document.visibilityState === "visible" && Date.now() - started < 3000) window.open(web, "_blank", "noopener");
    }, 1500);
    return;
  }
  window.open(web, "_blank", "noopener");
}
