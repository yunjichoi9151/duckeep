import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, Skeleton } from "@otbon/react";
import { safeNextPath } from "@duckeep/shared";
import { PageShell } from "@/components/page-shell";
import { BellIcon, BookmarkIcon, PhotoIcon } from "@/components/icons";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import { cookies } from "next/headers";
import { LoginButtons } from "./login-buttons";
import styles from "./page.module.css";
import { PUSH_ENABLED } from "@/lib/push-config";

export const metadata: Metadata = { title: "로그인", robots: { index: false, follow: false } };

const ERRORS: Record<string, string> = {
  link: "로그인하지 못했어요. 다시 시도해 주세요.",
  banned: "이용이 정지된 계정이에요. 문의하기로 알려 주세요.",
};

// 회원 로그인. 로그인 없이도 저장은 이 기기에서 쓸 수 있고, 로그인하면 다른 기기에서도 이어지고 알림을 받아요.
export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  return (
    <PageShell>
      <div className={styles.wrap}>
        <h1 className={styles.title}>덕킵 시작하기</h1>
        {MEMBERS_ENABLED ? (
          <Suspense fallback={<Skeleton lines={2} />}>
            <LoginBody searchParams={searchParams} />
          </Suspense>
        ) : (
          <EmptyState
            title="회원 기능은 준비 중이에요"
            description="지금은 로그인 없이 게시물·일정 저장을 이 기기에서 쓸 수 있어요."
          />
        )}
      </div>
    </PageShell>
  );
}

async function LoginBody({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  // 지난번에 이 기기에서 쓴 로그인(lib/social-login.ts가 남긴 쿠키). 다른 서비스로 들어와 계정이 하나 더 생기는 일을 줄인다
  const last = (await cookies()).get("duckeep_last_login")?.value;
  return (
    <>
      {/* 할 수 있는 것 세 가지: 아이콘 칸 + 한 줄(일정 화면 정보 줄과 같은 모양) */}
      <ul className={styles.points}>
        {PUSH_ENABLED ? (
          <li>
            <span className={styles.pointIcon}>
              <BellIcon />
            </span>
            관심 작품의 새 일정을 알림으로 받아요
          </li>
        ) : null}
        <li>
          <span className={styles.pointIcon}>
            <BookmarkIcon />
          </span>
          저장한 일정·추천이 어느 기기에서나 이어져요
        </li>
        <li>
          <span className={styles.pointIcon}>
            <PhotoIcon />
          </span>
          아는 일정과 내 굿즈를 올려 덕후들과 나눠요
        </li>
      </ul>
      {error && ERRORS[error] ? (
        <p className={styles.error} role="alert">
          {ERRORS[error]}
        </p>
      ) : null}
      <LoginButtons next={safeNextPath(next, "/me")} last={last === "kakao" || last === "naver" ? last : null} />
      {/* 약관 동의는 처음 로그인한 뒤 가입 마무리 화면에서 받는다(그곳에 약관 링크가 있다). 여기선 안심 문구 한 줄만 */}
      <p className={styles.help}>사이트에는 직접 정한 활동명만 보여요. 카카오·네이버 이름이나 사진은 쓰지 않아요.</p>
    </>
  );
}
