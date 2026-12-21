// 화면 오류 자동 기록(브라우저 전용). 운영 사이트에서만 보내고, 같은 오류는 한 번 연 화면에서 한 번만 보낸다.
// 받는 쪽(log_client_error)은 같은 오류를 하루 한 줄로 묶어 횟수만 센다. 누가 겪었는지는 보내지 않는다.
import { createClient } from "@/lib/supabase/client";
import { deviceSummary } from "@/lib/device-summary";

const sent = new Set<string>();
let total = 0;

/** 우리가 고칠 수 없는 오류(확장 프로그램·다른 사이트 스크립트·브라우저 경고)는 버린다 */
const IGNORE = [/ResizeObserver loop/i, /^Script error\.?$/i, /chrome-extension:|moz-extension:|safari-extension:/i, /Load failed$/, /NetworkError|Failed to fetch/i, /AbortError|signal is aborted/i];

/** 짧은 해시(FNV-1a) */
function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

export function reportClientError(err: unknown, where?: string): void {
  try {
    if (process.env.NODE_ENV !== "production") return;
    const e = err instanceof Error ? err : new Error(typeof err === "string" ? err : JSON.stringify(err)?.slice(0, 300) ?? "알 수 없는 오류");
    const message = `${where ? `[${where}] ` : ""}${e.message || e.name}`.slice(0, 500);
    const stack = (e.stack ?? "").slice(0, 2000);
    // 오류 화면까지 뜬 경우(화면·전체)는 원인을 알아야 하니 연결 오류여도 기록한다
    const screen = where === "화면" || where === "전체";
    // 걸러 낼 말은 앞에 붙인 "[window] " 같은 꼬리표 없이 원래 문구로 본다(꼬리표 때문에 ^로 시작하는 규칙이 안 걸렸다)
    const raw = e.message || e.name;
    if (!screen && IGNORE.some((re) => re.test(raw) || re.test(stack))) return;
    // 첫 줄 위치까지 같으면 같은 오류(줄 번호는 배포마다 바뀌니 파일 이름만)
    const frame = (stack.split("\n").find((l) => l.includes("/_next/")) ?? "").replace(/:\d+:\d+\)?$/, "").replace(/\?[^ )]*/, "");
    const fingerprint = hash(`${e.message}|${frame}`);
    if (sent.has(fingerprint) || total >= 10) return;
    sent.add(fingerprint);
    total++;
    // supabase 요청은 then을 붙여야 실제로 보내진다(그냥 부르기만 하면 아무것도 안 간다)
    createClient()
      .rpc("log_client_error", {
        p_fingerprint: fingerprint,
        p_message: message,
        p_stack: stack,
        p_page: `${window.location.pathname}${window.location.search}`.slice(0, 200),
        p_device: deviceSummary(),
      })
      .then(
        () => {},
        () => {},
      );
  } catch {
    // 기록하다 난 오류는 무시한다
  }
}
