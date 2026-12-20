"use client";

// 새 배포가 나오면 열어 둔 화면을 새로 불러온다.
// 홈 화면에 추가한 덕킵(앱)은 당겨서 새로고침이 없어서, 그냥 두면 옛 화면이 계속 남고 옛 파일을 찾다 "화면을 불러오지 못했어요"가 뜬다.
// - 다시 열거나(앱으로 돌아오기) 10분마다 /api/version을 확인한다
// - 새 배포면: 입력 중이 아니면 바로, 입력 중이면 다음 화면 이동 때 새로 불러온다
// - 같은 새 배포로는 한 번만 새로 불러온다(캐시 때문에 값이 바로 안 바뀌어도 되풀이하지 않게)
// - 배포는 그대로여도 1분 넘게 다른 앱에 갔다 오면 지금 화면의 내용(새 일정·글)만 조용히 다시 받는다(router.refresh, 스크롤·입력은 그대로)
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

const MINE = process.env.NEXT_PUBLIC_BUILD_ID ?? "";
const RELOADED_KEY = "duckeep:reloaded-for";

function reloadFor(id: string) {
  try {
    if (sessionStorage.getItem(RELOADED_KEY) === id) return;
    sessionStorage.setItem(RELOADED_KEY, id);
  } catch {
    // 저장소를 못 써도 새로 불러온다
  }
  window.location.reload();
}

/** 글을 쓰는 중인지(입력칸에 커서가 있거나 쓰기·고치기 화면) */
function isEditing() {
  const el = document.activeElement;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || (el instanceof HTMLElement && el.isContentEditable)) return true;
  return /\/(new|edit)(\/|$)/.test(window.location.pathname);
}

export function VersionWatcher() {
  const pathname = usePathname();
  const router = useRouter();
  const stale = useRef<string | null>(null);

  useEffect(() => {
    if (!MINE || process.env.NODE_ENV !== "production") return;
    let last = 0;
    let hiddenAt = 0;
    const check = async () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      const away = hiddenAt ? Date.now() - hiddenAt : 0;
      hiddenAt = 0;
      if (Date.now() - last < 30_000) return;
      last = Date.now();
      try {
        const res = await fetch(`/api/version?t=${Date.now()}`, { cache: "no-store" });
        const { id } = (await res.json()) as { id?: string };
        if (!id) return;
        if (id === MINE) {
          if (away > 60_000 && !isEditing()) router.refresh();
          return;
        }
        stale.current = id;
        if (!isEditing()) reloadFor(id);
      } catch {
        // 연결이 끊겼으면 다음에 다시 본다
      }
    };
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    const timer = window.setInterval(check, 10 * 60_000);
    return () => {
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
      window.clearInterval(timer);
    };
  }, [router]);

  // 옛 배포인 채로 다른 화면으로 옮기면 그 화면부터는 새 배포로
  useEffect(() => {
    if (stale.current) reloadFor(stale.current);
  }, [pathname]);

  return null;
}
