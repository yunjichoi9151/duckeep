"use client";

// 카카오·네이버(·스레드) 로그인 버튼. 각 서비스의 버튼 안내(색·로고)를 따르기 위해 옷본 Button 대신 직접 그린다.
// 카카오·네이버는 덕킵 서버(/auth/<서비스>/start)를 거쳐, 스레드는 Supabase를 거쳐 /auth/callback으로 돌아온다.
// 아이폰 홈 화면 덕킵에서는 ?home=<challenge>를 붙여 시작한다(Safari에서 끝나도 번호로 넘겨받도록, lib/home-login.ts).
import { useState } from "react";
import { toast } from "@otbon/react";
import type { Provider } from "@supabase/supabase-js";
import { beginHomeLogin, isIosHomeScreen } from "@/lib/home-login";
import { HomeLoginResume } from "./home/resume";
import { createClient } from "@/lib/supabase/client";
import { LOGIN_PROVIDERS, THREADS_PROVIDER } from "@/lib/login-config";
import styles from "./page.module.css";

export function LoginButtons({ next }: { next: string }) {
  const [pending, setPending] = useState<string | null>(null);

  // 홈 화면 덕킵이면 비밀 값을 만들어 두고 ?home=을 붙여 이동한다. 그 밖에는 링크 그대로
  async function go(event: React.MouseEvent<HTMLAnchorElement>, provider: "kakao" | "naver") {
    setPending(provider);
    if (!isIosHomeScreen()) return;
    event.preventDefault();
    const challenge = await beginHomeLogin(next);
    // 서버 경로(route handler)가 카카오·네이버로 보내는 주소라 화면 이동이 아니라 전체 이동이 맞다
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/auth/${provider}/start?next=${encodeURIComponent(next)}&home=${challenge}`;
  }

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
      <HomeLoginResume />
      {LOGIN_PROVIDERS.kakao ? (
        <a
          className={styles.kakao}
          href={`/auth/kakao/start?next=${encodeURIComponent(next)}`}
          onClick={(e) => void go(e, "kakao")}
          aria-disabled={!!pending}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.mark}>
            <path
              fill="currentColor"
              d="M12 3C6.48 3 2 6.48 2 10.78c0 2.79 1.86 5.23 4.66 6.6l-.95 3.48a.38.38 0 0 0 .57.41l4.07-2.69c.54.07 1.09.11 1.65.11 5.52 0 10-3.48 10-7.78S17.52 3 12 3Z"
            />
          </svg>
          {pending === "kakao" ? "카카오로 이동 중…" : "카카오로 시작하기"}
        </a>
      ) : null}
      {LOGIN_PROVIDERS.naver ? (
        <a
          className={styles.naver}
          href={`/auth/naver/start?next=${encodeURIComponent(next)}`}
          onClick={(e) => void go(e, "naver")}
          aria-disabled={!!pending}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true" className={styles.mark}>
            <path fill="currentColor" d="M13.56 10.7 6.17 0H0v20h6.44V9.3L13.83 20H20V0h-6.44v10.7Z" />
          </svg>
          {pending === "naver" ? "네이버로 이동 중…" : "네이버로 시작하기"}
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
