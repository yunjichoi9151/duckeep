// 지금 어떤 환경에서 열었는지(브라우저 전용). 알림 안내를 환경마다 다르게 보여 줄 때 쓴다.
// 스레드·인스타 같은 앱 안 브라우저는 알림을 받을 수 없어서, 일반 브라우저로 옮기는 안내가 먼저다.

export type Platform = "ios" | "android" | "desktop";

/** 링크를 연 앱(앱 안 브라우저). 일반 브라우저면 null */
export type InAppName = "threads" | "instagram" | "facebook" | "kakaotalk" | "naver" | "line" | "x" | "band" | "daum" | "tiktok" | "other";

export const IN_APP_LABEL: Record<InAppName, string> = {
  threads: "스레드",
  instagram: "인스타그램",
  facebook: "페이스북",
  kakaotalk: "카카오톡",
  naver: "네이버 앱",
  line: "라인",
  x: "X(트위터)",
  band: "밴드",
  daum: "다음 앱",
  tiktok: "틱톡",
  other: "지금 쓰는 앱",
};

export type BrowserEnv = {
  platform: Platform;
  inApp: InAppName | null;
  /** 홈 화면(또는 설치한 앱)에서 연 덕킵 */
  standalone: boolean;
  /** 이 환경에서 웹 알림 구독이 가능한지 */
  pushSupported: boolean;
  permission: NotificationPermission | "unsupported";
  /** 아이폰 iOS 버전(예: 17.4). 아이폰이 아니거나 모르면 null */
  iosVersion: number | null;
  /** 안드로이드 브라우저 이름(안내 문구용) */
  androidBrowser: "chrome" | "samsung" | "whale" | "firefox" | "edge" | "other" | null;
  /** 아이폰 브라우저(홈 화면 추가 안내용) */
  iosBrowser: "safari" | "chrome" | "other" | null;
};

/** 앱 안 브라우저 찾기. 순서가 중요하다(인스타·스레드는 페이스북 표시도 같이 달고 온다) */
function detectInApp(ua: string, platform: Platform): InAppName | null {
  if (/Barcelona/i.test(ua)) return "threads";
  if (/Instagram/i.test(ua)) return "instagram";
  if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) return "facebook";
  if (/KAKAOTALK/i.test(ua)) return "kakaotalk";
  if (/NAVER\(inapp|NAVER\//i.test(ua)) return "naver";
  if (/\bLine\//i.test(ua)) return "line";
  if (/Twitter/i.test(ua)) return "x";
  if (/BAND\//i.test(ua)) return "band";
  if (/DaumApps|DaumDevice/i.test(ua)) return "daum";
  if (/BytedanceWebview|musical_ly|TikTok/i.test(ua)) return "tiktok";
  // 그 밖의 안드로이드 앱 안 화면(WebView)은 "; wv)"가 붙는다
  if (platform === "android" && /; wv\)/.test(ua)) return "other";
  // 아이폰 앱 안 화면은 "Safari/" 표시가 없다(Safari·크롬·엣지 등 일반 브라우저는 있다)
  if (platform === "ios" && !/Safari\//.test(ua) && !isStandaloneNow()) return "other";
  return null;
}

function isStandaloneNow(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function readBrowserEnv(): BrowserEnv {
  const ua = navigator.userAgent;
  // 아이패드는 데스크톱 맥처럼 자신을 소개하지만 터치가 된다
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const platform: Platform = ios ? "ios" : /Android/i.test(ua) ? "android" : "desktop";
  const iosMatch = ua.match(/OS (\d+)[._](\d+)/);
  const versionMatch = ua.match(/Version\/(\d+)\.(\d+)/);
  // iOS 26부터 Safari는 기기 버전을 "OS 18_x"로 고정해 보내고, 실제 버전은 "Version/26.x"에 담는다. 둘 중 큰 값을 쓴다
  const osVer = iosMatch ? Number(`${iosMatch[1]}.${iosMatch[2]}`) : null;
  const safariVer = versionMatch ? Number(`${versionMatch[1]}.${versionMatch[2]}`) : null;
  const iosVersion = ios ? (osVer === null && safariVer === null ? null : Math.max(osVer ?? 0, safariVer ?? 0)) : null;
  const pushSupported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  return {
    platform,
    inApp: detectInApp(ua, platform),
    standalone: isStandaloneNow(),
    pushSupported,
    permission: "Notification" in window ? Notification.permission : "unsupported",
    iosVersion,
    androidBrowser:
      platform !== "android"
        ? null
        : /SamsungBrowser/i.test(ua)
          ? "samsung"
          : /Whale/i.test(ua)
            ? "whale"
            : /Firefox/i.test(ua)
              ? "firefox"
              : /EdgA/i.test(ua)
                ? "edge"
                : /Chrome/i.test(ua)
                  ? "chrome"
                  : "other",
    iosBrowser: !ios ? null : /CriOS/.test(ua) ? "chrome" : /FxiOS|EdgiOS|Whale|NAVER/.test(ua) ? "other" : "safari",
  };
}

/**
 * 앱 안 브라우저에서 일반 브라우저로 바로 여는 주소. 없으면 null(메뉴에서 직접 옮기도록 안내).
 * - 카카오톡: kakaotalk://web/openExternal (안드로이드·아이폰)
 * - 라인: ?openExternalBrowser=1 (안드로이드·아이폰)
 * - 그 밖의 안드로이드 앱: intent:// 로 크롬을 연다(크롬이 없으면 원래 주소로)
 * - 그 밖의 아이폰 앱: 없음(앱이 막는다)
 */
export function openExternalUrl(env: BrowserEnv, url: string): string | null {
  // 아이폰의 스레드·인스타 같은 앱은 Safari로 바로 보내는 주소(x-safari-https://)를 막아 버튼을 눌러도 아무 일이 없다.
  // 그래서 아이폰은 카카오톡·라인만 버튼을 주고, 나머지는 메뉴에서 옮기는 방법을 보여 준다
  if (env.inApp === "kakaotalk") return `kakaotalk://web/openExternal?url=${encodeURIComponent(url)}`;
  if (env.inApp === "line") {
    const u = new URL(url);
    u.searchParams.set("openExternalBrowser", "1");
    return u.toString();
  }
  if (env.platform === "android" && env.inApp) {
    const u = new URL(url);
    return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`;
  }
  return null;
}
