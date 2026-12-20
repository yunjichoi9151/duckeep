"use client";

// 카카오·네이버(·스레드) 로그인 버튼. 각 서비스의 버튼 안내(색·로고)를 따르기 위해 옷본 Button 대신 직접 그린다.
// 카카오·네이버는 덕킵 서버(/auth/<서비스>/start)를 거쳐, 스레드는 Supabase를 거쳐 /auth/callback으로 돌아온다.
import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "@otbon/react";
import type { Provider } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { LOGIN_PROVIDERS, THREADS_PROVIDER } from "@/lib/login-config";
import styles from "./page.module.css";

export function LoginButtons({ next, last }: { next: string; last: "kakao" | "naver" | null }) {
  const [pending, setPending] = useState<string | null>(null);
  const iosApp = useSyncExternalStore(noSubscribe, isIosHomeScreenApp, () => false);

  useEffect(() => {
    // 로그인 화면을 닫고 돌아오면 "이동 중…"을 풀어 다시 누를 수 있게
    const reset = () => document.visibilityState === "visible" && setPending(null);
    window.addEventListener("pageshow", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      window.removeEventListener("pageshow", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, []);

  async function signIn(provider: string) {
    setPending(provider);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: provider as Provider,
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      setPending(null);
      toast.show({ message: "로그인 화면을 열지 못했어요. 잠시 후 다시 시도해 주세요", icon: "error" });
    }
  }

  return (
    <div className={styles.buttons}>
      {LOGIN_PROVIDERS.kakao ? (
        <a
          className={styles.kakao}
          href={`/auth/kakao/start?next=${encodeURIComponent(next)}`}
          onClick={() => setPending("kakao")}
          aria-disabled={!!pending}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.mark}>
            <path
              fill="currentColor"
              d="M12 3C6.48 3 2 6.48 2 10.78c0 2.79 1.86 5.23 4.66 6.6l-.95 3.48a.38.38 0 0 0 .57.41l4.07-2.69c.54.07 1.09.11 1.65.11 5.52 0 10-3.48 10-7.78S17.52 3 12 3Z"
            />
          </svg>
          {pending === "kakao" ? "카카오로 이동 중…" : "카카오로 시작하기"}
          {last === "kakao" ? <span className={styles.lastBadge}>지난번 로그인</span> : null}
        </a>
      ) : null}
      {LOGIN_PROVIDERS.kakao && iosApp ? (
        <p className={styles.appNote}>
          홈 화면 덕킵에서는 <b>카카오톡으로 로그인</b>을 누르면 돌아왔을 때 로그인이 이어지지 않을 수 있어요. 카카오 화면 아래의 <b>계정 정보 입력</b>(또는 암호 채우기)으로 로그인해 주세요.
        </p>
      ) : null}
      {LOGIN_PROVIDERS.naver ? (
        <a
          className={styles.naver}
          href={`/auth/naver/start?next=${encodeURIComponent(next)}`}
          onClick={() => setPending("naver")}
          aria-disabled={!!pending}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true" className={styles.mark}>
            <path fill="currentColor" d="M13.56 10.7 6.17 0H0v20h6.44V9.3L13.83 20H20V0h-6.44v10.7Z" />
          </svg>
          {pending === "naver" ? "네이버로 이동 중…" : "네이버로 시작하기"}
          {last === "naver" ? <span className={styles.lastBadge}>지난번 로그인</span> : null}
        </a>
      ) : null}
      {LOGIN_PROVIDERS.threads ? (
        <button type="button" className={styles.threads} onClick={() => signIn(THREADS_PROVIDER)} disabled={!!pending}>
          {pending === THREADS_PROVIDER ? "스레드로 이동 중…" : "스레드로 시작하기"}
        </button>
      ) : null}
    </div>
  );
}

const noSubscribe = () => () => {};

/** 아이폰 홈 화면 덕킵: 카카오 화면이 앱 위에 따로 뜨고, 카카오톡 앱으로 넘어갔다 오면 그 화면이 처음으로 돌아가 로그인이 이어지지 않는다 */
function isIosHomeScreenApp() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios && !!standalone;
}
