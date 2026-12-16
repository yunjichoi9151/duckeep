import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, Skeleton } from "@otbon/react";
import { safeNextPath } from "@duckeep/shared";
import { PageShell } from "@/components/page-shell";
import { MEMBERS_ENABLED } from "@/lib/login-config";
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
  return (
    <>
      <ul className={styles.points}>
        {PUSH_ENABLED ? <li>저장한 일정·관심 작품 일정을 알림으로 받아요(아침 브리핑, 시작 10분 전)</li> : null}
        <li>저장한 덕질템·일정이 다른 기기에서도 이어져요</li>
        <li>내가 아는 일정과 굿즈 자랑을 올려 다른 덕후와 나눠요</li>
        <li>사이트에는 직접 정한 활동명만 보여요</li>
      </ul>
      {error && ERRORS[error] ? (
        <p className={styles.error} role="alert">
          {ERRORS[error]}
        </p>
      ) : null}
      <LoginButtons next={safeNextPath(next, "/me")} />
      <p className={styles.help}>
        처음 로그인하면 활동명을 정하고, 만 14세 이상인지 확인해요. <Link href="/terms">이용약관</Link>·
        <Link href="/privacy">개인정보 처리방침</Link>
      </p>
    </>
  );
}
